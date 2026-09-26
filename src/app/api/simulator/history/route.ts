import { NextRequest, NextResponse } from "next/server";
import { and, eq, ne, desc } from "drizzle-orm";
import { db } from "@/db/client";
import { agentRuns, conversations, customers, leads, messages, toolCalls } from "@/db/schema";

/**
 * Loads full conversation + lead-state history for a given WhatsApp
 * number, so the simulator can restore a past conversation instead
 * of always starting fresh. Public (see proxy.ts) for the same
 * reason as /api/customers.
 */
export async function GET(req: NextRequest) {
  const whatsappNumber = req.nextUrl.searchParams.get("whatsappNumber");
  if (!whatsappNumber) return NextResponse.json({ error: "whatsappNumber is required" }, { status: 400 });

  const [customer] = await db.select().from(customers).where(eq(customers.whatsappNumber, whatsappNumber)).limit(1);
  if (!customer) return NextResponse.json({ messages: [], lead: null });

  const [conversation] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.customerId, customer.id))
    .orderBy(desc(conversations.id))
    .limit(1);

  if (!conversation) return NextResponse.json({ messages: [], lead: null });

  const msgs = await db.select().from(messages).where(eq(messages.conversationId, conversation.id)).orderBy(messages.id);
  const [lead] = await db
    .select()
    .from(leads)
    .where(and(eq(leads.customerId, customer.id), ne(leads.stage, "won")))
    .orderBy(desc(leads.id))
    .limit(1);

  const runs = await db.select().from(agentRuns).where(eq(agentRuns.conversationId, conversation.id)).orderBy(agentRuns.id);
  const toolCallsByRun: Record<number, (typeof toolCalls.$inferSelect)[]> = {};
  for (const run of runs) {
    toolCallsByRun[run.id] = await db.select().from(toolCalls).where(eq(toolCalls.agentRunId, run.id)).orderBy(toolCalls.id);
  }

  return NextResponse.json({
    conversationId: conversation.id,
    conversationStatus: conversation.status,
    messages: msgs,
    lead: lead ?? null,
    agentRuns: runs.map((r) => ({ ...r, toolCalls: toolCallsByRun[r.id] ?? [] })),
  });
}
