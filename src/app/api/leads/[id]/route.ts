import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import {
  agentRuns, appointments, conversations, customers, leadActivities, leads, messages, toolCalls,
} from "@/db/schema";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const leadId = Number(id);
  if (!Number.isInteger(leadId)) return NextResponse.json({ error: "Invalid lead id" }, { status: 400 });

  const [lead] = await db.select().from(leads).where(eq(leads.id, leadId)).limit(1);
  if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  const [customer] = await db.select().from(customers).where(eq(customers.id, lead.customerId)).limit(1);
  const activities = await db.select().from(leadActivities).where(eq(leadActivities.leadId, leadId)).orderBy(leadActivities.createdAt);
  const apptRows = await db.select().from(appointments).where(eq(appointments.leadId, leadId));

  let conversationMessages: (typeof messages.$inferSelect)[] = [];
  let runs: (typeof agentRuns.$inferSelect & { toolCalls: (typeof toolCalls.$inferSelect)[] })[] = [];

  if (lead.conversationId) {
    conversationMessages = await db.select().from(messages).where(eq(messages.conversationId, lead.conversationId)).orderBy(messages.id);
    const runRows = await db.select().from(agentRuns).where(eq(agentRuns.conversationId, lead.conversationId)).orderBy(agentRuns.id);
    runs = await Promise.all(
      runRows.map(async (run) => {
        const calls = await db.select().from(toolCalls).where(eq(toolCalls.agentRunId, run.id)).orderBy(toolCalls.id);
        return { ...run, toolCalls: calls };
      })
    );
  }

  const [conversation] = lead.conversationId
    ? await db.select().from(conversations).where(eq(conversations.id, lead.conversationId)).limit(1)
    : [null];

  return NextResponse.json({ lead, customer, activities, appointments: apptRows, messages: conversationMessages, conversation, agentRuns: runs });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const leadId = Number(id);
  if (!Number.isInteger(leadId)) return NextResponse.json({ error: "Invalid lead id" }, { status: 400 });

  const body = await req.json().catch(() => null);
  const allowedStages = ["won", "lost", "new", "contacted", "qualified", "proposal", "appointment"];
  if (!body || typeof body.stage !== "string" || !allowedStages.includes(body.stage)) {
    return NextResponse.json({ error: "Invalid stage" }, { status: 400 });
  }

  await db.update(leads).set({ stage: body.stage, updatedAt: new Date() }).where(eq(leads.id, leadId));
  await db.insert(leadActivities).values({ leadId, type: "manual_stage_change", description: `Admin manually set stage to "${body.stage}".` });

  return NextResponse.json({ ok: true });
}
