import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { conversations, customers, handoffs, leads } from "@/db/schema";

export async function GET() {
  const rows = await db
    .select({
      id: handoffs.id,
      reason: handoffs.reason,
      status: handoffs.status,
      createdAt: handoffs.createdAt,
      conversationId: handoffs.conversationId,
      leadId: leads.id,
      leadScore: leads.score,
      customerName: customers.name,
      customerWhatsapp: customers.whatsappNumber,
    })
    .from(handoffs)
    .innerJoin(conversations, eq(handoffs.conversationId, conversations.id))
    .innerJoin(customers, eq(conversations.customerId, customers.id))
    .leftJoin(leads, eq(handoffs.leadId, leads.id))
    .orderBy(desc(handoffs.createdAt));

  return NextResponse.json({ handoffs: rows });
}
