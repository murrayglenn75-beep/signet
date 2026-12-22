import { afterAll, describe, expect, it } from "vitest";
import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres");
const uuid = () => crypto.randomUUID();
type Payload = Parameters<typeof sql.json>[0];

async function append(org: string, type: string, id: string, event: string, payload: Payload, demo = false) {
  return sql.begin(async tx => {
    await tx`select set_config('request.jwt.claims', ${JSON.stringify({sub: uuid(), role: "authenticated", org_id: org, demo_mode: demo})}, true)`;
    await tx`set local role authenticated`;
    const [row] = await tx`select append_event(${org}::uuid, ${type}, ${id}::uuid, ${event}, ${tx.json(payload)}, 'human', null) as seq`;
    return Number(row.seq);
  });
}

async function project(org: string) {
  const id = uuid();
  await append(org, "engagement", id, "engagement.created", {name: "Pilot project", client: "Synthetic client", fee_model: "tm", fee_amount: 1000, planned_cost: 400, planned_hours: 10});
  return id;
}
const linePayload = (engagement_id: string) => ({engagement_id, label: "Labour", budget_hours: 10, rate: 100, cost_rate: 40});
const timePayload = (engagement_id: string, budget_line_id: string | null) => ({engagement_id, budget_line_id, hours: 2, person: "Synthetic staff", cost_rate: 40, billable: true, note: ""});

afterAll(async () => { await sql.end(); });
describe("pilot event boundaries", () => {
  it("rejects cross-organization status changes without altering the victim project", async () => {
    const victim = await project(uuid());
    await expect(append(uuid(), "engagement", victim, "engagement.status_changed", {status: "paused"})).rejects.toThrow(/PILOT_GUARD/);
    const [row] = await sql`select status from proj_engagements where stream_id = ${victim}::uuid`;
    expect(row.status).toBe("active");
  });
  it("rejects budget and change-order references to another tenant", async () => {
    const victim = await project(uuid()), org = uuid();
    await expect(append(org, "budget_line", uuid(), "budget_line.created", linePayload(victim))).rejects.toThrow(/PILOT_GUARD/);
    await expect(append(org, "change_order", uuid(), "change_order.requested", {engagement_id: victim, description: "Scope", est_hours: 1, est_fee: 100})).rejects.toThrow(/PILOT_GUARD/);
  });
  it("rejects a budget line from a different engagement in the same tenant", async () => {
    const org = uuid(), a = await project(org), b = await project(org), line = uuid();
    await append(org, "budget_line", line, "budget_line.created", linePayload(b));
    await expect(append(org, "time_entry", uuid(), "time_entry.logged", timePayload(a, line))).rejects.toThrow(/PILOT_GUARD/);
  });
  it("prevents duplicate time entries from inflating costs", async () => {
    const org = uuid(), id = await project(org), entry = uuid();
    const results = await Promise.allSettled([
      append(org, "time_entry", entry, "time_entry.logged", timePayload(id, null)),
      append(org, "time_entry", entry, "time_entry.logged", timePayload(id, null))
    ]);
    expect(results.filter(x => x.status === "fulfilled")).toHaveLength(1);
    const [row] = await sql`select hours_logged, cost_accrued from proj_engagements where stream_id = ${id}::uuid`;
    expect(Number(row.hours_logged)).toBe(2);
    expect(Number(row.cost_accrued)).toBe(80);
  });
  it("rejects direct change-order approval without a command reservation", async () => {
    const org = uuid(), id = await project(org), co = uuid();
    await append(org, "change_order", co, "change_order.requested", {engagement_id: id, description: "Scope", est_hours: 1, est_fee: 100});
    await expect(append(org, "change_order", co, "change_order.decided", {change_order_id: co, decision: "approve", approved_hours: 1, approved_fee: 100})).rejects.toThrow(/PILOT_GUARD/);
  });
  it("rejects negative monetary input and demo mutations", async () => {
    const org = uuid(), id = await project(org);
    await expect(append(org, "budget_line", uuid(), "budget_line.created", {...linePayload(id), rate: -1})).rejects.toThrow(/PILOT_GUARD/);
    await expect(append(org, "budget_line", uuid(), "budget_line.created", linePayload(id), true)).rejects.toThrow(/read-only/);
  });
});
