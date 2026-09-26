import { NextResponse } from "next/server";
import { desc, eq, ne, and } from "drizzle-orm";
import { db } from "@/db/client";
import { conversations, customers, leads } from "@/db/schema";

/**
 * Powers the simulator's customer selector. Public (see proxy.ts) so
 * the /demo/whatsapp page works for a recruiter with no credentials —
 * this is demo/fictional NovaHome data, not real customer PII.
 */
export async function GET() {
  const allCustomers = await db.select().from(customers).orderBy(desc(customers.updatedAt));

  const withContext = await Promise.all(
    allCustomers.map(async (c) => {
      const [conversation] = await db
        .select()
        .from(conversations)
        .where(eq(conversations.customerId, c.id))
        .orderBy(desc(conversations.id))
        .limit(1);
      const [lead] = await db
        .select()
        .from(leads)
        .where(and(eq(leads.customerId, c.id), ne(leads.stage, "won")))
        .orderBy(desc(leads.id))
        .limit(1);
      return {
        id: c.id,
        name: c.name,
        whatsappNumber: c.whatsappNumber,
        conversationId: conversation?.id ?? null,
        leadStage: lead?.stage ?? null,
        leadScore: lead?.score ?? null,
      };
    })
  );

  return NextResponse.json({ customers: withContext });
}
