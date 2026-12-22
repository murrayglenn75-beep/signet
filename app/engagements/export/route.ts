import { createClient } from "../../../lib/supabase/server";
import { toCsv } from "../../../lib/pilot/csv";

export const dynamic = "force-dynamic";

const fields = ["stream_id", "name", "client", "fee_model", "status", "fee_amount", "planned_cost", "planned_hours", "hours_logged", "cost_accrued", "approved_co_hours", "unbilled_amount", "last_event_seq"] as const;

const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
function fail(message: string, status: number) {
  return new Response(message, { status, headers });
}

export async function GET() {
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  const claims = auth?.claims;
  if (authError || !claims?.sub || typeof claims.org_id !== "string") {
    return fail("Authentication required.", 401);
  }

  // Never use a service-role client or caller-supplied org. Explicit scope
  // is defense in depth; database RLS is still authoritative.
  const { data, error, count } = await supabase.from("proj_engagements")
    .select("stream_id,name,client,fee_model,status,fee_amount,planned_cost,planned_hours,hours_logged,cost_accrued,approved_co_hours,unbilled_amount,last_event_seq", { count: "exact" })
    .eq("org_id", claims.org_id)
    .order("stream_id")
    .limit(1000);

  if (error || !data || count === null) return fail("Export unavailable.", 503);
  // Do not silently truncate larger portfolios.
  if (count !== data.length) return fail("Portfolio exceeds the current export limit of 1,000 projects.", 422);

  const csv = toCsv(fields, data.map(row => fields.map(field => row[field])));
  return new Response(csv, {
    headers: {
      ...headers,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="signet-engagements.csv"',
    },
  });
}
