import { db } from "@/db/client";
import { conversations, customers, leads, messages } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { ConversationsInbox } from "@/components/conversations-inbox";

export const dynamic = "force-dynamic";

async function getConversations() {
  const convos = await db
    .select({ id: conversations.id, status: conversations.status, updatedAt: conversations.updatedAt, customerName: customers.name, customerWhatsapp: customers.whatsappNumber })
    .from(conversations)
    .innerJoin(customers, eq(conversations.customerId, customers.id))
    .orderBy(desc(conversations.updatedAt));

  return Promise.all(
    convos.map(async (c) => {
      const [last] = await db.select().from(messages).where(eq(messages.conversationId, c.id)).orderBy(desc(messages.id)).limit(1);
      const [lead] = await db.select().from(leads).where(eq(leads.conversationId, c.id)).orderBy(desc(leads.id)).limit(1);
      return {
        ...c,
        lastMessage: last?.content ?? null,
        lastMessageAt: (last?.createdAt ?? c.updatedAt).toISOString(),
        leadId: lead?.id ?? null,
        leadStage: lead?.stage ?? null,
        leadScore: lead?.score ?? null,
      };
    })
  );
}

export default async function ConversationsPage() {
  const rows = await getConversations();
  return (
    <div className="p-6 md:p-8 space-y-6 max-w-6xl">
      <div>
        <h1 className="font-display text-2xl font-semibold">Conversations</h1>
        <p className="mt-1 text-sm text-ink-soft">Inbox view of every WhatsApp thread — transcript on the right, AI tool activity one tab over.</p>
      </div>
      <ConversationsInbox initial={rows} />
    </div>
  );
}
