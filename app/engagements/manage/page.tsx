import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { SignetShell } from "../../../components/signet-shell";
import { PilotEntryForm } from "../../../components/pilot-entry-form";
import { createClient } from "../../../lib/supabase/server";

export const dynamic = "force-dynamic";
export default async function ManagePage() {
  const supabase = await createClient();
  const {data,error} = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub || typeof claims.org_id !== "string") redirect("/login?next=/engagements/manage");
  const demo = claims.demo_mode === true || claims.org_id === "d0000000-0000-0000-0000-000000000001";
  const enabled = !demo && process.env.SIGNET_PILOT_WRITES_ENABLED === "true";
  const [projects,budgets] = enabled ? await Promise.all([
    supabase.from("proj_engagements").select("stream_id,name,client",{count:"exact"}).eq("org_id",claims.org_id).eq("status","active").order("name").limit(1000),
    supabase.from("proj_budget_lines").select("stream_id,engagement_id,label",{count:"exact"}).eq("org_id",claims.org_id).order("label").limit(1000)
  ]) : [null,null];
  const available = enabled && projects && budgets && !projects.error && !budgets.error && projects.data && budgets.data && projects.count === projects.data.length && budgets.count === budgets.data.length;
  return <SignetShell active="engagements" crumb="Manage projects">
    <div className="content">
      <section className="hero page-hero">
        <h1>Manage projects</h1>
        <p>Record project scope, budget lines, labour and change requests through the event kernel. Changes require an authorized workspace.</p>
        <p><a href="/engagements">Return to engagement dashboard</a></p>
      </section>
      {!available?<p role="status">{demo?"Demo workspaces are read-only.":!enabled?"Data entry is disabled until release verification is complete.":"Project data could not be loaded completely. Entries are disabled."}</p>:
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%, 300px),1fr))",gap:16}}>
          {(["project","budget","time","change"] as const).map(kind=><PilotEntryForm key={kind} kind={kind} projects={projects.data!} budgets={budgets.data!} commandId={randomUUID()}/>)}
        </div>}
    </div>
  </SignetShell>;
}
