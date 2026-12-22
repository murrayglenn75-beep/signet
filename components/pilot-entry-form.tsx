"use client";
import { useActionState, useState, type ReactNode } from "react";
import { submitPilot, type PilotState } from "../app/actions/pilot";

type Project = { stream_id:string; name:string|null; client:string|null };
type Budget = { stream_id:string; engagement_id:string; label:string|null };
type Kind = "project"|"budget"|"time"|"change";
const initial: PilotState = {status:"idle"};
const titles = {project:"Create project",budget:"Add budget line",time:"Record labour",change:"Request scope change"};
const fieldStyle = {display:"grid",gap:6,fontSize:13};
const inputStyle = {background:"var(--surface-2, #172033)",border:"1px solid #718096",borderRadius:6,padding:10,color:"inherit",minWidth:0,width:"100%"};
function Field({label,children}:{label:string;children:ReactNode}) {return <label style={fieldStyle}>{label}{children}</label>;}
function Text({label,name,max=160}:{label:string;name:string;max?:number}) {return <Field label={label}><input name={name} maxLength={max} required style={inputStyle}/></Field>;}
function Amount({label,name,hours=false,positive=false}:{label:string;name:string;hours?:boolean;positive?:boolean}) {return <Field label={label}><input name={name} type="number" step="0.01" min={positive?"0.01":"0"} max={hours?"999999.99":"999999999.99"} required style={inputStyle}/></Field>;}

export function PilotEntryForm({kind,projects,budgets,commandId}:{kind:Kind;projects:Project[];budgets:Budget[];commandId:string}) {
  const [state,action,pending] = useActionState(submitPilot,initial);
  const [id,setId] = useState(commandId);
  const [project,setProject] = useState("");
  const [billable,setBillable] = useState(false);
  const complete = state.status === "success";
  return <section style={{border:"1px solid #526075",padding:18,borderRadius:12}}>
    <h2>{titles[kind]}</h2>
    <form action={action} key={id} style={{display:"grid",gap:12}}>
      <input type="hidden" name="command_id" value={id}/>
      <input type="hidden" name="kind" value={kind}/>
      <fieldset disabled={pending||complete} style={{display:"grid",gap:12,border:0,padding:0,margin:0,minWidth:0}}>
        {kind==="project"?<>
          <Text label="Project name" name="name"/>
          <Text label="Client name" name="client"/>
          <Field label="Fee model"><select name="fee_model" defaultValue="fixed" style={inputStyle}><option value="fixed">Fixed fee</option><option value="tm">Time and materials</option><option value="retainer">Retainer</option></select></Field>
          <Amount label="Contract fee (€)" name="fee_amount"/>
          <Amount label="Planned cost (€)" name="planned_cost"/>
          <Amount label="Planned hours" name="planned_hours" hours positive/>
        </>:<>
          <Field label="Project"><select name="engagement_id" value={project} onChange={e=>setProject(e.target.value)} required style={inputStyle}><option value="">Select a project</option>{projects.map(p=><option key={p.stream_id} value={p.stream_id}>{p.name} — {p.client}</option>)}</select></Field>
          {kind==="budget"?<>
            <Text label="Budget label" name="label"/>
            <Amount label="Budget hours" name="budget_hours" hours positive/>
            <Amount label="Billing rate (€ / hour)" name="rate"/>
            <Amount label="Cost rate (€ / hour)" name="cost_rate"/>
          </>:kind==="time"?<>
            <Field label="Budget line"><select key={project} name="budget_line_id" required={billable} style={inputStyle}><option value="">No line (nonbillable only)</option>{budgets.filter(b=>b.engagement_id===project).map(b=><option key={b.stream_id} value={b.stream_id}>{b.label}</option>)}</select></Field>
            <Text label="Team member" name="person"/>
            <Amount label="Hours worked" name="hours" hours positive/>
            <Amount label="Actual labour cost (€ / hour)" name="cost_rate"/>
            <label><input type="checkbox" name="billable" checked={billable} onChange={e=>setBillable(e.target.checked)}/> Billable</label>
            <Field label="Work notes"><textarea name="note" maxLength={500} style={inputStyle}/></Field>
          </>:<>
            <Text label="Scope description" name="description" max={500}/>
            <Amount label="Additional estimated hours" name="est_hours" hours positive/>
            <Amount label="Additional estimated fee (€)" name="est_fee"/>
          </>}
        </>}
        <button type="submit" disabled={pending||complete} style={inputStyle}>{pending?"Recording…":titles[kind]}</button>
      </fieldset>
      {state.message&&<p role="status">{state.message}</p>}
      {complete&&<a href="/engagements/manage">Record another entry</a>}
    </form>
  </section>;
}
