import { and, eq, lte, notInArray } from "drizzle-orm";
import { db } from "../../db/client";
import { customers, followUps, leadActivities, leads, messages } from "../../db/schema";
import { getWhatsAppProvider } from "../whatsapp";
import { runAutomationForEvent } from "./engine";

const STALE_MINUTES_BEFORE_FOLLOW_UP = 60;

/**
 * Demo-mode "clock tick" for follow-up automation. Section 11 of the
 * spec asks for follow-ups to be demonstrable without waiting days:
 * calling this endpoint (see /api/automation/run) simulates time
 * passing by (a) auto-scheduling a follow-up for any qualified/contacted
 * lead that has gone quiet, and (b) sending any follow-up whose
 * scheduled time has now arrived.
 *
 * `asOf` defaults to real time but can be overridden so the demo can
 * fast-forward without actually waiting.
 */
export async function runFollowUpTick(asOf: Date = new Date()) {
  const scheduled: number[] = [];
  const sent: number[] = [];

  // (a) auto-schedule follow-ups for leads that have gone quiet
  const staleThreshold = new Date(asOf.getTime() - STALE_MINUTES_BEFORE_FOLLOW_UP * 60_000);
  const candidateLeads = await db
    .select()
    .from(leads)
    .where(
      and(
        notInArray(leads.stage, ["won", "lost"]),
        lte(leads.lastCustomerMessageAt, staleThreshold)
      )
    );

  for (const lead of candidateLeads) {
    if (!lead.lastCustomerMessageAt) continue;
    const [pending] = await db
      .select()
      .from(followUps)
      .where(and(eq(followUps.leadId, lead.id), eq(followUps.status, "pending")))
      .limit(1);
    if (pending) continue;

    const { firedRules } = await runAutomationForEvent("no_response", { leadId: lead.id });
    if (firedRules.length > 0) scheduled.push(lead.id);
  }

  // (b) send any follow-up whose scheduled time has arrived
  const due = await db
    .select()
    .from(followUps)
    .where(and(eq(followUps.status, "pending"), lte(followUps.scheduledFor, asOf)));

  const whatsapp = await getWhatsAppProvider();

  for (const followUp of due) {
    const [lead] = await db.select().from(leads).where(eq(leads.id, followUp.leadId)).limit(1);
    if (!lead) continue;
    const [customer] = await db.select().from(customers).where(eq(customers.id, lead.customerId)).limit(1);
    if (!customer || !lead.conversationId) continue;

    await db.insert(messages).values({
      conversationId: lead.conversationId,
      direction: "outbound",
      sender: "system",
      content: followUp.message,
    });
    await whatsapp.sendMessage(customer.whatsappNumber, followUp.message);
    await db.update(followUps).set({ status: "sent", sentAt: asOf }).where(eq(followUps.id, followUp.id));
    await db.insert(leadActivities).values({
      leadId: lead.id,
      type: "follow_up_sent",
      description: `Automated follow-up sent: "${followUp.message}"`,
    });
    sent.push(followUp.id);
  }

  return { scheduledLeadIds: scheduled, sentFollowUpIds: sent, asOf: asOf.toISOString() };
}
