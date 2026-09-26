import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { conversations, customers, leads, messages } from "@/db/schema";

export async function GET() {
  const convos = await db
    .select({
      id: conversations.id, status: conversations.status, updatedAt: conversations.updatedAt,
      customerName: customers.name, customerWhatsapp: customers.whatsappNumber,
    })
    .from(conversations)
    .innerJoin(customers, eq(conversations.customerId, customers.id))
    .orderBy(desc(conversations.updatedAt));

  const withContext = await Promise.all(
    convos.map(async (c) => {
      const [last] = await db.select().from(messages).where(eq(messages.conversationId, c.id)).orderBy(desc(messages.id)).limit(1);
      const [lead] = await db.select().from(leads).where(eq(leads.conversationId, c.id)).orderBy(desc(leads.id)).limit(1);
      return { ...c, lastMessage: last?.content ?? null, lastMessageAt: last?.createdAt ?? c.updatedAt, leadId: lead?.id ?? null, leadStage: lead?.stage ?? null, leadScore: lead?.score ?? null };
    })
  );

  return NextResponse.json({ conversations: withContext });
}
