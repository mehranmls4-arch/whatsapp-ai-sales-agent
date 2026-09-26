import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { agentRuns, conversations, customers, leads, messages, toolCalls } from "@/db/schema";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const conversationId = Number(id);
  if (!Number.isInteger(conversationId)) return NextResponse.json({ error: "Invalid conversation id" }, { status: 400 });

  const [conversation] = await db.select().from(conversations).where(eq(conversations.id, conversationId)).limit(1);
  if (!conversation) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [customer] = await db.select().from(customers).where(eq(customers.id, conversation.customerId)).limit(1);
  const msgs = await db.select().from(messages).where(eq(messages.conversationId, conversationId)).orderBy(messages.id);
  const [lead] = await db.select().from(leads).where(eq(leads.conversationId, conversationId)).limit(1);

  const runs = await db.select().from(agentRuns).where(eq(agentRuns.conversationId, conversationId)).orderBy(agentRuns.id);
  const runsWithTools = await Promise.all(
    runs.map(async (run) => ({ ...run, toolCalls: await db.select().from(toolCalls).where(eq(toolCalls.agentRunId, run.id)).orderBy(toolCalls.id) }))
  );

  return NextResponse.json({ conversation, customer, messages: msgs, lead: lead ?? null, agentRuns: runsWithTools });
}
