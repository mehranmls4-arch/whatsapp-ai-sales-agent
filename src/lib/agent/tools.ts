import { eq } from "drizzle-orm";
import type { z } from "zod";
import { z as zLib } from "zod";
import { db } from "../../db/client";
import { appointments, customers, handoffs, leadActivities, leads, conversations } from "../../db/schema";
import { searchProducts, catalogHasProductUnderBudget } from "../catalog/search";
import { recommendProducts } from "../catalog/recommend";
import { computeLeadScore } from "../scoring/lead-score";
import { advanceStage } from "./stage";
import { runAutomationForEvent } from "../automation/engine";
import {
  SearchProductsInputSchema,
  RecommendProductsInputSchema,
  CreateAppointmentInputSchema,
  HumanHandoffInputSchema,
  UpdateCrmInputSchema,
  LeadStateSchema,
  type LeadState,
} from "../validation/schemas";

export interface ToolContext {
  leadId: number;
  conversationId: number;
  customerId: number;
  messageCount: number;
}

export interface ToolDefinition<TInput = unknown> {
  name: string;
  description: string;
  inputSchema: z.ZodType<TInput>;
  execute: (input: TInput, ctx: ToolContext) => Promise<Record<string, unknown>>;
}

async function loadLead(leadId: number) {
  const [lead] = await db.select().from(leads).where(eq(leads.id, leadId)).limit(1);
  if (!lead) throw new Error(`Lead ${leadId} not found`);
  return lead;
}

function leadToState(lead: Awaited<ReturnType<typeof loadLead>>): LeadState {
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

const EmptyInputSchema = zLib.object({});

export const getCustomerProfileTool: ToolDefinition<Record<string, never>> = {
  name: "get_customer_profile",
  description: "Fetch the customer's known profile and current lead state (name, location, prior requirements).",
  inputSchema: EmptyInputSchema,
  async execute(_input, ctx) {
    const [customer] = await db.select().from(customers).where(eq(customers.id, ctx.customerId)).limit(1);
    const lead = await loadLead(ctx.leadId);
    return {
      customer: customer ? { name: customer.name, whatsapp_number: customer.whatsappNumber, location: customer.location } : null,
      lead_state: leadToState(lead),
      stage: lead.stage,
      score: lead.score,
    };
  },
};

export const searchProductsTool: ToolDefinition<z.infer<typeof SearchProductsInputSchema>> = {
  name: "search_products",
  description: "Search the real NovaHome product catalog by category, budget range, and keyword. Returns actual in-database products only — never invent a product that isn't returned here.",
  inputSchema: SearchProductsInputSchema,
  async execute(input) {
    const parsed = SearchProductsInputSchema.parse(input);
    const rows = await searchProducts(parsed);
    return {
      count: rows.length,
      products: rows.map((p) => ({
        sku: p.sku, name: p.name, category: p.category, price: p.price,
        stock_status: p.stockStatus, attributes: p.attributes, description: p.description,
      })),
    };
  },
};

export const recommendProductsTool: ToolDefinition<z.infer<typeof RecommendProductsInputSchema>> = {
  name: "recommend_products",
  description: "Rank real catalog products against the customer's stated category/budget/size using a documented deterministic scoring formula. Use this once enough requirements are known.",
  inputSchema: RecommendProductsInputSchema,
  async execute(input) {
    const parsed = RecommendProductsInputSchema.parse(input);
    const ranked = await recommendProducts(parsed);
    return {
      count: ranked.length,
      recommendations: ranked.map((r) => ({
        sku: r.product.sku, name: r.product.name, price: r.product.price,
        stock_status: r.product.stockStatus, attributes: r.product.attributes,
        match_score: r.matchScore, match_reasons: r.matchReasons,
      })),
    };
  },
};

export const qualifyLeadTool: ToolDefinition<Record<string, never>> = {
  name: "qualify_lead",
  description: "Recompute the lead's qualification score from its current structured state using the documented scoring rubric, and persist it.",
  inputSchema: EmptyInputSchema,
  async execute(_input, ctx) {
    const lead = await loadLead(ctx.leadId);
    const state = leadToState(lead);
    const catalogMatch = state.budget_max
      ? await catalogHasProductUnderBudget(state.product_category, state.budget_max)
      : false;

    const result = computeLeadScore(state, { messageCount: ctx.messageCount, catalogHasMatchInBudget: catalogMatch });

    let newStage = lead.stage;
    if (result.score >= 70) newStage = advanceStage(newStage, "qualified");
    else if (lead.stage === "new") newStage = advanceStage(newStage, "contacted");

    await db.update(leads)
      .set({ score: result.score, scoreFactors: result.factorMap, stage: newStage, updatedAt: new Date() })
      .where(eq(leads.id, ctx.leadId));

    await db.insert(leadActivities).values({
      leadId: ctx.leadId,
      type: "qualification",
      description: `Lead score recalculated: ${result.score}/100 (${result.stage}). Factors: ${
        result.factors.map((f) => `${f.factor}(+${f.points})`).join(", ") || "none"
      }.`,
    });

    if (result.score >= 70) await runAutomationForEvent("lead_qualified", { leadId: ctx.leadId, score: result.score });
    if (result.score >= 85) await runAutomationForEvent("high_value_lead", { leadId: ctx.leadId, score: result.score });

    return { score: result.score, stage: newStage, factors: result.factors };
  },
};

export const updateCrmTool: ToolDefinition<z.infer<typeof UpdateCrmInputSchema>> = {
  name: "update_crm",
  description: "Persist newly learned structured lead fields (category, budget, timeline, location, etc.) to the CRM.",
  inputSchema: UpdateCrmInputSchema,
  async execute(input, ctx) {
    const parsed = UpdateCrmInputSchema.parse(input);
    const patch = parsed.patch;
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (patch.intent !== undefined) updates.intent = patch.intent;
    if (patch.product_category !== undefined) updates.productCategory = patch.product_category;
    if (patch.quantity !== undefined) updates.quantity = patch.quantity;
    if (patch.budget_max !== undefined) updates.budgetMax = patch.budget_max;
    if (patch.preferred_size !== undefined) updates.preferredSize = patch.preferred_size;
    if (patch.location !== undefined) updates.location = patch.location;
    if (patch.purchase_timeline !== undefined) updates.purchaseTimeline = patch.purchase_timeline;
    if (patch.appointment_interest !== undefined) updates.appointmentInterest = patch.appointment_interest;

    await db.update(leads).set(updates).where(eq(leads.id, ctx.leadId));

    const fields = Object.keys(patch);
    if (fields.length > 0) {
      await db.insert(leadActivities).values({
        leadId: ctx.leadId,
        type: "crm_update",
        description: `CRM fields updated: ${fields.join(", ")}.`,
      });
    }
    return { updated_fields: fields };
  },
};

export const createAppointmentTool: ToolDefinition<z.infer<typeof CreateAppointmentInputSchema>> = {
  name: "create_appointment",
  description: "Create an appointment request (showroom visit, call-back, or demo) when the customer expresses appointment intent.",
  inputSchema: CreateAppointmentInputSchema,
  async execute(input, ctx) {
    const parsed = CreateAppointmentInputSchema.parse(input);
    const [appt] = await db.insert(appointments).values({
      leadId: ctx.leadId, customerId: ctx.customerId,
      preferredTimeText: parsed.preferred_time_text, notes: parsed.notes, status: "pending",
    }).returning();

    await db.update(leads).set({ appointmentInterest: true }).where(eq(leads.id, ctx.leadId));

    const lead = await loadLead(ctx.leadId);
    await db.update(leads).set({ stage: advanceStage(lead.stage, "appointment_booked") }).where(eq(leads.id, ctx.leadId));

    await db.insert(leadActivities).values({
      leadId: ctx.leadId,
      type: "appointment_requested",
      description: `Appointment requested${parsed.preferred_time_text ? ` for "${parsed.preferred_time_text}"` : ""}.`,
    });

    await runAutomationForEvent("appointment_requested", { leadId: ctx.leadId });
    return { appointment_id: appt.id, status: appt.status };
  },
};

export const humanHandoffTool: ToolDefinition<z.infer<typeof HumanHandoffInputSchema>> = {
  name: "human_handoff",
  description: "Escalate the conversation to a human sales rep. Use when the customer explicitly asks for a human, is frustrated, needs negotiation, or the request is outside the agent's confidence (payment/order issues, unusual requests, very high-value leads).",
  inputSchema: HumanHandoffInputSchema,
  async execute(input, ctx) {
    const parsed = HumanHandoffInputSchema.parse(input);
    const [handoff] = await db.insert(handoffs).values({
      leadId: parsed.lead_id ?? ctx.leadId,
      conversationId: parsed.conversation_id,
      reason: parsed.reason,
      status: "open",
    }).returning();

    await db.update(conversations).set({ status: "handoff", updatedAt: new Date() }).where(eq(conversations.id, ctx.conversationId));

    await db.insert(leadActivities).values({
      leadId: ctx.leadId, type: "human_handoff", description: `Escalated to human: ${parsed.reason}`,
    });

    await runAutomationForEvent("human_requested", { leadId: ctx.leadId });
    return { handoff_id: handoff.id, status: handoff.status };
  },
};

export const AGENT_TOOLS: ToolDefinition<never>[] = [
  getCustomerProfileTool, searchProductsTool, recommendProductsTool, qualifyLeadTool,
  updateCrmTool, createAppointmentTool, humanHandoffTool,
] as unknown as ToolDefinition<never>[];

export function getToolByName(name: string): ToolDefinition<never> | undefined {
  return AGENT_TOOLS.find((t) => t.name === name);
}
