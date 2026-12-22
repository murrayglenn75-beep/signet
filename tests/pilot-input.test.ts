import { describe, expect, it } from "vitest";
import { parsePilotInput } from "../lib/pilot/input";
const uuid = "e1000000-0000-4000-8000-000000000001";
const project = {kind:"project",command_id:uuid,name:"  Pilot  ",client:"Synthetic",fee_model:"fixed",fee_amount:"1000.25",planned_cost:"500",planned_hours:"10.5"};
function form(values:Record<string,string>) {
  const result = new FormData();
  for (const [k,v] of Object.entries(values)) result.set(k,v);
  return result;
}
describe("pilot input validation",()=>{
  it("normalizes valid amounts and preserves command id",()=>{
    expect(parsePilotInput(form(project))).toEqual({streamId:uuid,eventType:"engagement.created",payload:{name:"Pilot",client:"Synthetic",fee_model:"fixed",fee_amount:1000.25,planned_cost:500,planned_hours:10.5}});
  });
  it("rejects malformed, negative, excessive precision and blank amounts",()=>{
    for(const fee_amount of ["","-2","1.234","1e3","NaN","Infinity","9999999999"]) expect(()=>parsePilotInput(form({...project,fee_amount}))).toThrow();
  });
  it("requires a valid command id and nonblank project name",()=>{
    expect(()=>parsePilotInput(form({...project,command_id:"invalid"}))).toThrow();
    expect(()=>parsePilotInput(form({...project,name:"   "}))).toThrow();
  });
  it("requires positive planned hours and a known fee model",()=>{
    expect(()=>parsePilotInput(form({...project,planned_hours:"0"}))).toThrow();
    expect(()=>parsePilotInput(form({...project,fee_model:"other"}))).toThrow();
  });
  it("requires a budget line for billable time",()=>{
    const entry={kind:"time",command_id:uuid,engagement_id:uuid,person:"Synthetic",hours:"2",cost_rate:"25",billable:"on",note:""};
    expect(()=>parsePilotInput(form(entry))).toThrow(/budget line/);
    expect(parsePilotInput(form({...entry,budget_line_id:uuid})).payload).toMatchObject({hours:2,billable:true});
  });
});
