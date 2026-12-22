"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../lib/supabase/server";
import { parsePilotInput } from "../../lib/pilot/input";

export type PilotState = {status:"idle"|"success"|"error"; message?:string};

export async function submitPilot(_previous: PilotState, form: FormData): Promise<PilotState> {
  if (process.env.SIGNET_PILOT_WRITES_ENABLED !== "true") return {status:"error",message:"Pilot writes are disabled until release verification is complete."};
  const supabase = await createClient();
  const {data,error} = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub || typeof claims.org_id !== "string" || claims.demo_mode === true || claims.org_id === "d0000000-0000-0000-0000-000000000001") return {status:"error",message:"An authorized non-demo workspace is required."};
  let command: ReturnType<typeof parsePilotInput>;
  try { command = parsePilotInput(form); } catch (e) { return {status:"error",message:e instanceof Error ? e.message : "Invalid command."}; }
  const result = await supabase.rpc("pilot_submit_event", {p_stream_id:command.streamId,p_event_type:command.eventType,p_payload:command.payload});
  if (result.error) {
    // Do not leak database internals or another tenant's identifiers.
    return {status:"error",message:result.error.message?.startsWith("CHANGE_ORDER:") ? "Scope limit reached. Record an authorized change-order decision first." : "Entry not confirmed. Retry the same entry or contact support; do not create a new command until its status is known."};
  }
  const seq = String(result.data ?? "");
  if (!/^[1-9]\d*$/.test(seq)) return {status:"error",message:"Entry receipt not confirmed. Retry the same command."};
  for (const path of ["/","/engagements","/engagements/manage","/change-orders","/signals","/trust-ledger"]) revalidatePath(path);
  return {status:"success",message:"Recorded successfully. Ledger sequence " + seq + "."};
}
