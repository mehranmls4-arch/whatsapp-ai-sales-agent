import { eq } from "drizzle-orm";
import { db } from "../../db/client";
import { automationRules, followUps, notifications } from "../../db/schema";

export type AutomationTrigger =
  | "new_lead" | "lead_qualified" | "high_value_lead" | "appointment_requested"
  | "no_response" | "human_requested" | "product_inquiry";

interface AutomationContext {
  leadId: number;
  customerName?: string | null;
  score?: number;
}

export async function runAutomationForEvent(
  trigger: AutomationTrigger,
  ctx: AutomationContext
): Promise<{ firedRules: string[] }> {
  const rules = await db.select().from(automationRules).where(eq(automationRules.trigger, trigger));
  const fired: string[] = [];

  for (const rule of rules) {
    if (!rule.enabled) continue;
    switch (rule.action) {
      case "notify_human": {
        const threshold = Number(rule.config?.scoreThreshold ?? 0);
        if (trigger !== "high_value_lead" || (ctx.score ?? 0) >= threshold) {
          await db.insert(notifications).values({
            type: "automation",
            title: `Rule "${rule.name}" triggered`,
            body: `Lead #${ctx.leadId}${ctx.customerName ? ` (${ctx.customerName})` : ""} triggered "${trigger}".`,
            relatedLeadId: ctx.leadId,
          });
          fired.push(rule.name);
        }
        break;
      }
      case "schedule_follow_up": {
        const delayMinutes = Number(rule.config?.delayMinutes ?? 60);
        const message = typeof rule.config?.message === "string"
          ? rule.config.message
          : "Hi, just checking whether you'd like help with what we discussed earlier.";
        await db.insert(followUps).values({
          leadId: ctx.leadId,
          scheduledFor: new Date(Date.now() + delayMinutes * 60_000),
          message,
          status: "pending",
        });
        fired.push(rule.name);
        break;
      }
      case "update_stage":
        fired.push(rule.name);
        break;
      default:
        break;
    }
  }
  return { firedRules: fired };
}
