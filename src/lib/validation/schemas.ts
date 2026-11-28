import { z } from "zod";

/**
 * Structured lead state the agent progressively fills in as the
 * conversation continues. All fields are optional because the agent
 * fills them incrementally rather than demanding everything at once.
 */
export const PRODUCT_CATEGORIES = [
  "sofa",
  "bed",
  "dining_table",
  "wardrobe",
  "office_furniture",
  "brakes",
  "oil_change",
  "diagnostics",
  "tires",
  "ac_heating",
  "maintenance",
] as const;

export const LeadStateSchema = z.object({
  intent: z.enum(["purchase", "inquiry", "browsing", "complaint", "unknown"]).optional(),
  product_category: z
    .enum([...PRODUCT_CATEGORIES, "unknown"])
    .optional(),
  quantity: z.number().int().positive().max(100).optional(),
  budget_max: z.number().int().positive().max(100_000_000).optional(),
  preferred_size: z.string().max(64).optional(),
  location: z.string().max(128).optional(),
  purchase_timeline: z
    .enum(["immediate", "within_1_week", "within_2_weeks", "within_1_month", "just_browsing", "unknown"])
    .optional(),
  appointment_interest: z.boolean().optional(),
  wants_human: z.boolean().optional(),
});
export type LeadState = z.infer<typeof LeadStateSchema>;

/** Input contract for the search_products tool. */
export const SearchProductsInputSchema = z.object({
  category: z.enum(PRODUCT_CATEGORIES).optional(),
  budget_max: z.number().int().positive().optional(),
  budget_min: z.number().int().nonnegative().optional(),
  keyword: z.string().max(128).optional(),
  limit: z.number().int().positive().max(20).default(5),
});
export type SearchProductsInput = z.infer<typeof SearchProductsInputSchema>;

/** Input contract for the recommend_products tool. */
export const RecommendProductsInputSchema = z.object({
  category: z.enum(PRODUCT_CATEGORIES).optional(),
  budget_max: z.number().int().positive().optional(),
  preferred_size: z.string().max(64).optional(),
  limit: z.number().int().positive().max(10).default(3),
});
export type RecommendProductsInput = z.infer<typeof RecommendProductsInputSchema>;

/** Input contract for the create_appointment tool. */
export const CreateAppointmentInputSchema = z.object({
  lead_id: z.number().int().positive(),
  preferred_time_text: z.string().max(128).optional(),
  notes: z.string().max(1000).optional(),
});
export type CreateAppointmentInput = z.infer<typeof CreateAppointmentInputSchema>;

/** Input contract for the human_handoff tool. */
export const HumanHandoffInputSchema = z.object({
  lead_id: z.number().int().positive().optional(),
  conversation_id: z.number().int().positive(),
  reason: z.string().min(3).max(500),
});
export type HumanHandoffInput = z.infer<typeof HumanHandoffInputSchema>;

/** Input contract for the update_crm tool. */
export const UpdateCrmInputSchema = z.object({
  lead_id: z.number().int().positive(),
  patch: LeadStateSchema.partial(),
});
export type UpdateCrmInput = z.infer<typeof UpdateCrmInputSchema>;

/** Inbound WhatsApp Cloud API webhook payload (subset actually used). */
export const WhatsAppInboundMessageSchema = z.object({
  from: z.string().min(5).max(32),
  id: z.string(),
  timestamp: z.string(),
  type: z.literal("text"),
  text: z.object({ body: z.string().max(4096) }),
});
export type WhatsAppInboundMessage = z.infer<typeof WhatsAppInboundMessageSchema>;

export const WhatsAppWebhookEntrySchema = z.object({
  object: z.string(),
  entry: z.array(
    z.object({
      id: z.string(),
      changes: z.array(
        z.object({
          value: z.object({
            messaging_product: z.literal("whatsapp"),
            metadata: z.object({
              display_phone_number: z.string().optional(),
              phone_number_id: z.string().optional(),
            }),
            contacts: z
              .array(z.object({ profile: z.object({ name: z.string() }).optional(), wa_id: z.string() }))
              .optional(),
            messages: z.array(WhatsAppInboundMessageSchema).optional(),
          }),
          field: z.string(),
        })
      ),
    })
  ),
});
export type WhatsAppWebhookPayload = z.infer<typeof WhatsAppWebhookEntrySchema>;

/** Simulator send-message request from the internal dashboard. */
export const SimulatorSendSchema = z.object({
  customerWhatsappNumber: z.string().min(5).max(32),
  customerName: z.string().max(128).optional(),
  message: z.string().min(1).max(4096),
});
export type SimulatorSendInput = z.infer<typeof SimulatorSendSchema>;
