const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function field(form: FormData, name: string, max = 160) {
  const value = form.get(name);
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) throw new Error("Invalid " + name.replaceAll("_", " ") + ".");
  return value.trim();
}
function id(form: FormData, name: string) {
  const value = field(form, name, 36);
  if (!uuidPattern.test(value)) throw new Error("Invalid " + name.replaceAll("_", " ") + ".");
  return value;
}
function amount(form: FormData, name: string, max = 999999999.99, positive = false) {
  const value = field(form, name, 20);
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) throw new Error("Enter a nonnegative amount with at most two decimals for " + name.replaceAll("_", " ") + ".");
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed > max || (positive && parsed <= 0)) throw new Error("Amount outside permitted range.");
  return parsed;
}
export function parsePilotInput(form: FormData) {
  const streamId = id(form, "command_id");
  const kind = field(form, "kind");
  const hours = (name: string, positive = false) => amount(form, name, 999999.99, positive);
  if (kind === "project") {
    const fee_model = field(form, "fee_model");
    if (!["fixed", "tm", "retainer"].includes(fee_model)) throw new Error("Invalid fee model.");
    return {streamId, eventType:"engagement.created", payload:{name:field(form,"name"),client:field(form,"client"),fee_model,fee_amount:amount(form,"fee_amount"),planned_cost:amount(form,"planned_cost"),planned_hours:hours("planned_hours",true)}};
  }
  const engagement_id = id(form, "engagement_id");
  if (kind === "budget") return {streamId,eventType:"budget_line.created",payload:{engagement_id,label:field(form,"label"),budget_hours:hours("budget_hours",true),rate:amount(form,"rate"),cost_rate:amount(form,"cost_rate")}};
  if (kind === "time") {
    const billable = form.get("billable") === "on";
    const line = form.get("budget_line_id");
    const budget_line_id = line ? id(form,"budget_line_id") : null;
    if (billable && !budget_line_id) throw new Error("Select a budget line for billable time.");
    const note = form.get("note");
    if (typeof note !== "string" || note.length > 500) throw new Error("Notes must be 500 characters or fewer.");
    return {streamId,eventType:"time_entry.logged",payload:{engagement_id,budget_line_id,hours:hours("hours",true),person:field(form,"person"),cost_rate:amount(form,"cost_rate"),billable,note:note.trim()}};
  }
  if (kind === "change") return {streamId,eventType:"change_order.requested",payload:{engagement_id,description:field(form,"description",500),est_hours:hours("est_hours",true),est_fee:amount(form,"est_fee")}};
  throw new Error("Unknown command.");
}
