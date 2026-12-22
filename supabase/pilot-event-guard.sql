-- Release candidate; generated into a new migration by local CI only.
-- Review existing history for duplicates before any hosted deployment.
-- No data is rewritten and no browser table privileges are expanded.
create unique index if not exists pilot_time_entry_once
  on public.events (org_id, stream_id) where event_type = 'time_entry.logged';
create unique index if not exists pilot_change_order_decision_once
  on public.events (org_id, stream_id) where event_type = 'change_order.decided';

create or replace function public.pilot_guard_event()
returns trigger language plpgsql
set search_path = pg_catalog, public
as $$
declare
  p jsonb := new.payload;
  engagement uuid;
  field text;
  value numeric;
  wanted text;
begin
  wanted := split_part(new.event_type, '.', 1);
  if new.stream_type is distinct from wanted then
    raise exception 'PILOT_GUARD: stream type mismatch' using errcode = '22023';
  end if;

  if new.event_type in ('budget_line.created','time_entry.logged','change_order.requested',
                       'invoice.drafted','invoice.sent','invoice.paid') then
    engagement := (p->>'engagement_id')::uuid;
    if not exists (select 1 from public.proj_engagements
                   where stream_id = engagement and org_id = new.org_id) then
      raise exception 'PILOT_GUARD: engagement not in organization' using errcode = '42501';
    end if;
  end if;

  if new.event_type = 'engagement.status_changed' and not exists
    (select 1 from public.proj_engagements where stream_id = new.stream_id and org_id = new.org_id) then
    raise exception 'PILOT_GUARD: engagement not in organization' using errcode = '42501';
  end if;

  if new.event_type = 'time_entry.logged' and p->>'budget_line_id' is not null and not exists
    (select 1 from public.proj_budget_lines where stream_id = (p->>'budget_line_id')::uuid
     and org_id = new.org_id and engagement_id = engagement) then
    raise exception 'PILOT_GUARD: budget line not in engagement' using errcode = '42501';
  end if;

  if new.event_type in ('invoice.sent','invoice.paid') and not exists
    (select 1 from public.proj_invoices where stream_id = new.stream_id and org_id = new.org_id
     and engagement_id = engagement) then
    raise exception 'PILOT_GUARD: invoice not in engagement' using errcode = '42501';
  end if;

  if new.event_type = 'change_order.decided' then
    if (p->>'change_order_id')::uuid is distinct from new.stream_id or not exists
      (select 1 from public.proj_change_orders where stream_id = new.stream_id
       and org_id = new.org_id and status = 'requested') then
      raise exception 'PILOT_GUARD: change order not pending in organization' using errcode = '42501';
    end if;
    if p->>'decision' is null or p->>'decision' not in ('approve','absorb','decline') then
      raise exception 'PILOT_GUARD: invalid decision' using errcode = '22023';
    end if;
    -- Authenticated callers must have a matching pending reservation from
    -- the existing command boundary, not a direct append_event bypass.
    if auth.jwt()->>'role' = 'authenticated' and not exists
      (select 1 from public.change_order_commands c where c.org_id = new.org_id
       and c.change_order_id = new.stream_id and c.event_seq is null
       and c.decision = p->>'decision'
       and c.approved_hours = (p->>'approved_hours')::numeric
       and c.approved_fee = (p->>'approved_fee')::numeric) then
      raise exception 'PILOT_GUARD: change order command required' using errcode = '42501';
    end if;
    if (p->>'decision' = 'decline' and ((p->>'approved_hours')::numeric <> 0 or (p->>'approved_fee')::numeric <> 0))
       or (p->>'decision' = 'absorb' and (p->>'approved_fee')::numeric <> 0) then
      raise exception 'PILOT_GUARD: invalid decision amounts' using errcode = '22023';
    end if;
  end if;

  -- Validate finite, nonnegative operational numbers at the database, not
  -- solely in the browser. Restrict scale to the UI's two decimal places.
  foreach field in array case new.event_type
    when 'engagement.created' then array['fee_amount','planned_cost','planned_hours']
    when 'budget_line.created' then array['budget_hours','rate','cost_rate']
    when 'time_entry.logged' then array['hours','cost_rate']
    when 'change_order.requested' then array['est_hours','est_fee']
    when 'change_order.decided' then array['approved_hours','approved_fee']
    when 'invoice.drafted' then array['amount']
    else array[]::text[] end
  loop
    if jsonb_typeof(p->field) is distinct from 'number' then
      raise exception 'PILOT_GUARD: numeric field required: %', field using errcode = '22023';
    end if;
    value := (p->>field)::numeric;
    if value < 0 or value > 999999999.99 or value <> round(value,2)
      or (field in ('hours','planned_hours','budget_hours','est_hours','approved_hours') and value > 999999.99)
      or (field = 'hours' and value <= 0) then
      raise exception 'PILOT_GUARD: invalid numeric field: %', field using errcode = '22023';
    end if;
  end loop;
  return new;
end;
$$;

revoke all on function public.pilot_guard_event() from public, anon, authenticated;
-- Runs after events_chain, which serializes per organization. A rejection
-- rolls back the chain-head change as part of the same transaction.
create trigger zz_pilot_guard_event before insert on public.events
  for each row execute function public.pilot_guard_event();

-- Narrow, retry-aware entry point for the four pilot input workflows.
-- Existing append_event remains authoritative; this function derives both
-- organization and actor from the verified JWT and never accepts them.
create or replace function public.pilot_submit_event(
  p_stream_id uuid, p_event_type text, p_payload jsonb
) returns bigint
language plpgsql security definer
set search_path = pg_catalog, public
as $$
declare
  org uuid := (auth.jwt()->>'org_id')::uuid;
  actor uuid := auth.uid();
  existing public.events%rowtype;
  result_seq bigint;
begin
  if auth.jwt()->>'role' is distinct from 'authenticated' or org is null or actor is null
     or coalesce(auth.jwt()->>'demo_mode','false') = 'true' then
    raise exception 'PILOT_GUARD: authorized non-demo workspace required' using errcode = '42501';
  end if;
  if p_stream_id is null or p_event_type is null or p_event_type not in
    ('engagement.created','budget_line.created','time_entry.logged','change_order.requested') then
    raise exception 'PILOT_GUARD: unsupported pilot command' using errcode = '22023';
  end if;

  select * into existing from public.events
    where org_id = org and stream_id = p_stream_id and event_type = p_event_type;
  if found then
    if existing.payload is distinct from p_payload or existing.actor_id is distinct from actor::text then
      raise exception 'PILOT_GUARD: command ID conflicts with existing entry' using errcode = '23505';
    end if;
    return existing.seq;
  end if;

  begin
    result_seq := public.append_event(org, split_part(p_event_type,'.',1), p_stream_id,
      p_event_type, p_payload, 'human', actor::text);
  exception when unique_violation then
    select * into existing from public.events
      where org_id = org and stream_id = p_stream_id and event_type = p_event_type;
    if not found or existing.payload is distinct from p_payload or existing.actor_id is distinct from actor::text then
      raise;
    end if;
    result_seq := existing.seq;
  end;
  return result_seq;
end;
$$;
revoke all on function public.pilot_submit_event(uuid,text,jsonb) from public, anon;
grant execute on function public.pilot_submit_event(uuid,text,jsonb) to authenticated;
