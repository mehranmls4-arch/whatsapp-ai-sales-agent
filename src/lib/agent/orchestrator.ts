import { and, desc, eq, ne } from "drizzle-orm";
import { db } from "../../db/client";
import { agentRuns, conversations, customers, leadActivities, leads, messages, toolCalls } from "../../db/schema";
import { getAiProvider } from "../ai";
import type { ToolResultRecord } from "../ai/types";
import { getToolByName } from "./tools";
import { LeadStateSchema, type LeadState } from "../validation/schemas";
import { getWhatsAppProvider } from "../whatsapp";
import { runAutomationForEvent } from "../automation/engine";
import { isAutoRepairDomain } from "../domain";
import { AUTO_REPAIR_SYSTEM_PROMPT } from "../auto-repair/catalog";

const FURNITURE_SYSTEM_PROMPT = `You are NovaHome's WhatsApp sales assistant. NovaHome sells home furniture: sofas, beds, dining tables, wardrobes, and office furniture.

Rules:
- Be concise, warm, and professional, like a helpful showroom sales rep texting on WhatsApp.
- Progressively collect: product category, budget, preferred size, location, purchase timeline. Ask ONE clarifying question at a time — never a checklist.
- Never invent a product, price, or stock status. Only state what search_products / recommend_products actually returned.
- Call update_crm whenever you learn a new structured fact about the customer.
- Call qualify_lead after updating the CRM so the lead score stays current.
- Call recommend_products once you know at least the category and budget.
- Call create_appointment when the customer wants a call, showroom visit, or demo.
- Call human_handoff when the customer explicitly asks for a human, is frustrated, needs price negotiation, or the request is outside your confidence (payment/order issues, unusual requests).
- Keep replies under ~4 sentences.`;

function getActiveSystemPrompt(): string {
  return isAutoRepairDomain() ? AUTO_REPAIR_SYSTEM_PROMPT : FURNITURE_SYSTEM_PROMPT;
}

const MAX_ITERATIONS = 4;

function leadRowToState(lead: typeof leads.$inferSelect): LeadState {
  return LeadStateSchema.parse({
    intent: lead.intent ?? undefined,
    product_category: (lead.productCategory as LeadState["product_category"]) ?? undefined,
    quantity: lead.quantity ?? undefined,
    budget_max: lead.budgetMax ?? undefined,
    preferred_size: lead.preferredSize ?? undefined,
    location: lead.location ?? undefined,
    purchase_timeline: (lead.purchaseTimeline as LeadState["purchase_timeline"]) ?? undefined,
    appointment_interest: lead.appointmentInterest ?? undefined,
  });
}

export interface HandleIncomingMessageInput {
  customerWhatsappNumber: string;
  customerName?: string;
  text: string;
}

export interface HandleIncomingMessageResult {
  conversationId: number;
  leadId: number;
  customerId: number;
  reply: string | null;
  handedOff: boolean;
  toolResults: ToolResultRecord[];
  agentRunId: number | null;
}

async function findOrCreateCustomer(whatsappNumber: string, name?: string) {
  const [existing] = await db.select().from(customers).where(eq(customers.whatsappNumber, whatsappNumber)).limit(1);
  if (existing) {
    if (name && !existing.name) {
      await db.update(customers).set({ name, updatedAt: new Date() }).where(eq(customers.id, existing.id));
      return { ...existing, name };
    }
    return existing;
  }
  const [created] = await db.insert(customers).values({ whatsappNumber, name }).returning();
  return created;
}

async function findOrCreateActiveConversation(customerId: number) {
  const [existing] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.customerId, customerId), ne(conversations.status, "closed")))
    .orderBy(desc(conversations.id))
    .limit(1);
  if (existing) return existing;
  const [created] = await db.insert(conversations).values({ customerId, status: "active" }).returning();
  return created;
}

async function findOrCreateOpenLead(customerId: number, conversationId: number) {
  const [existing] = await db
    .select()
    .from(leads)
    .where(and(eq(leads.customerId, customerId), ne(leads.stage, "won"), ne(leads.stage, "lost")))
    .orderBy(desc(leads.id))
    .limit(1);
  if (existing) return { lead: existing, isNew: false };
  const [created] = await db.insert(leads).values({ customerId, conversationId }).returning();
  await db.insert(leadActivities).values({ leadId: created.id, type: "created", description: "Lead created from first WhatsApp message." });
  return { lead: created, isNew: true };
}

/**
 * Core conversation manager: receives one inbound WhatsApp-style
 * message, runs the AI agent's tool-calling loop, persists every
 * step (message, agent_run, tool_calls, lead updates), sends the
 * reply through the active WhatsApp provider, and returns a summary.
 */
export async function handleIncomingMessage(
  input: HandleIncomingMessageInput
): Promise<HandleIncomingMessageResult> {
  const startedAt = Date.now();
  const customer = await findOrCreateCustomer(input.customerWhatsappNumber, input.customerName);
  const conversation = await findOrCreateActiveConversation(customer.id);
  const { lead, isNew: isNewLead } = await findOrCreateOpenLead(customer.id, conversation.id);

  const [inboundMessage] = await db
    .insert(messages)
    .values({ conversationId: conversation.id, direction: "inbound", sender: "customer", content: input.text })
    .returning();

  await db.update(leads).set({ lastCustomerMessageAt: new Date() }).where(eq(leads.id, lead.id));

  if (isNewLead) {
    await runAutomationForEvent("new_lead", { leadId: lead.id, customerName: customer.name });
  }

  // A human has taken over this conversation — the AI stays silent.
  if (conversation.status === "handoff") {
    return {
      conversationId: conversation.id,
      leadId: lead.id,
      customerId: customer.id,
      reply: null,
      handedOff: true,
      toolResults: [],
      agentRunId: null,
    };
  }

  const priorMessages = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversation.id))
    .orderBy(messages.id);

  const history = priorMessages
    .filter((m) => m.id !== inboundMessage.id)
    .map((m) => ({ role: (m.sender === "customer" ? "user" : "assistant") as "user" | "assistant", content: m.content }));

  const provider = await getAiProvider();
  const toolResultsSoFar: ToolResultRecord[] = [];
  let finalText: string | null = null;
  let lastRationale = "";
  let iteration = 0;
  let usedProductTool = false;

  while (iteration < MAX_ITERATIONS) {
    const [freshLead] = await db.select().from(leads).where(eq(leads.id, lead.id)).limit(1);
    const decision = await provider.decide({
      systemPrompt: getActiveSystemPrompt(),
      history,
      latestMessage: input.text,
      leadState: leadRowToState(freshLead),
      leadId: lead.id,
      conversationId: conversation.id,
      toolNames: [],
      toolResultsSoFar,
      iteration,
    });

    lastRationale = decision.rationale ?? lastRationale;

    if (decision.toolCalls.length === 0) {
      finalText = decision.assistantText ?? "Thanks for your message — let me look into that.";
      break;
    }

    for (const call of decision.toolCalls) {
      const tool = getToolByName(call.name);
      if (!tool) {
        toolResultsSoFar.push({ name: call.name, input: call.input, output: { error: `Unknown tool: ${call.name}` } });
        continue;
      }
      if (call.name === "search_products" || call.name === "recommend_products") usedProductTool = true;

      const parsed = tool.inputSchema.safeParse(call.input);
      if (!parsed.success) {
        toolResultsSoFar.push({ name: call.name, input: call.input, output: { error: "Invalid tool input", issues: parsed.error.issues } });
        continue;
      }

      try {
        const messageCount = priorMessages.length + 1;
        const output = await tool.execute(parsed.data as never, {
          leadId: lead.id,
          conversationId: conversation.id,
          customerId: customer.id,
          messageCount,
        });
        toolResultsSoFar.push({ name: call.name, input: parsed.data, output });
      } catch (err) {
        toolResultsSoFar.push({ name: call.name, input: parsed.data, output: { error: err instanceof Error ? err.message : "Tool execution failed" } });
      }
    }

    iteration += 1;
  }

  if (finalText === null) {
    finalText = "Thanks for your patience — let me have a team member follow up on this shortly.";
  }

  const latencyMs = Date.now() - startedAt;
  const [agentRun] = await db
    .insert(agentRuns)
    .values({
      conversationId: conversation.id,
      messageId: inboundMessage.id,
      userMessage: input.text,
      decision: { rationale: lastRationale, iterations: iteration },
      finalResponse: finalText,
      provider: provider.name,
      model: provider.model ?? null,
      latencyMs,
    })
    .returning();

  if (toolResultsSoFar.length > 0) {
    await db.insert(toolCalls).values(
      toolResultsSoFar.map((t) => ({
        agentRunId: agentRun.id,
        toolName: t.name,
        input: t.input as Record<string, unknown>,
        output: t.output as Record<string, unknown>,
      }))
    );
  }

  if (usedProductTool) {
    await runAutomationForEvent("product_inquiry", { leadId: lead.id });
  }

  const [conversationAfter] = await db.select().from(conversations).where(eq(conversations.id, conversation.id)).limit(1);
  const handedOff = conversationAfter.status === "handoff";

  await db.insert(messages).values({
    conversationId: conversation.id,
    direction: "outbound",
    sender: handedOff ? "system" : "ai_agent",
    content: finalText,
  });

  const whatsapp = await getWhatsAppProvider();
  await whatsapp.sendMessage(customer.whatsappNumber, finalText);

  return {
    conversationId: conversation.id,
    leadId: lead.id,
    customerId: customer.id,
    reply: finalText,
    handedOff,
    toolResults: toolResultsSoFar,
    agentRunId: agentRun.id,
  };
}
