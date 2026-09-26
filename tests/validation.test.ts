import { describe, expect, it } from "vitest";
import {
  LeadStateSchema,
  SearchProductsInputSchema,
  CreateAppointmentInputSchema,
  HumanHandoffInputSchema,
  WhatsAppWebhookEntrySchema,
} from "../src/lib/validation/schemas";

describe("LeadStateSchema", () => {
  it("accepts a fully populated state", () => {
    const result = LeadStateSchema.safeParse({
      intent: "purchase", product_category: "sofa", quantity: 1, budget_max: 150000,
      preferred_size: "3-seater", location: "Karachi", purchase_timeline: "within_2_weeks",
      appointment_interest: true,
    });
    expect(result.success).toBe(true);
  });

  it("rejects an invalid product_category", () => {
    const result = LeadStateSchema.safeParse({ product_category: "kitchen_sink" });
    expect(result.success).toBe(false);
  });

  it("rejects a negative budget", () => {
    const result = LeadStateSchema.safeParse({ budget_max: -500 });
    expect(result.success).toBe(false);
  });
});

describe("SearchProductsInputSchema", () => {
  it("defaults limit to 5 when omitted", () => {
    const result = SearchProductsInputSchema.parse({});
    expect(result.limit).toBe(5);
  });

  it("rejects a limit above 20", () => {
    const result = SearchProductsInputSchema.safeParse({ limit: 50 });
    expect(result.success).toBe(false);
  });
});

describe("CreateAppointmentInputSchema", () => {
  it("requires a positive integer lead_id", () => {
    expect(CreateAppointmentInputSchema.safeParse({ lead_id: 1 }).success).toBe(true);
    expect(CreateAppointmentInputSchema.safeParse({ lead_id: -1 }).success).toBe(false);
    expect(CreateAppointmentInputSchema.safeParse({}).success).toBe(false);
  });
});

describe("HumanHandoffInputSchema", () => {
  it("requires conversation_id and a non-trivial reason", () => {
    expect(HumanHandoffInputSchema.safeParse({ conversation_id: 1, reason: "customer is upset" }).success).toBe(true);
    expect(HumanHandoffInputSchema.safeParse({ conversation_id: 1, reason: "a" }).success).toBe(false);
    expect(HumanHandoffInputSchema.safeParse({ reason: "customer asked" }).success).toBe(false);
  });
});

describe("WhatsAppWebhookEntrySchema", () => {
  it("parses a realistic Meta Cloud API text-message payload", () => {
    const payload = {
      object: "whatsapp_business_account",
      entry: [
        {
          id: "123",
          changes: [
            {
              value: {
                messaging_product: "whatsapp",
                metadata: { display_phone_number: "15551234567", phone_number_id: "999" },
                contacts: [{ profile: { name: "Ahmed" }, wa_id: "923001234567" }],
                messages: [
                  { from: "923001234567", id: "wamid.abc", timestamp: "1710000000", type: "text", text: { body: "Hi" } },
                ],
              },
              field: "messages",
            },
          ],
        },
      ],
    };
    const result = WhatsAppWebhookEntrySchema.safeParse(payload);
    expect(result.success).toBe(true);
  });

  it("rejects a payload missing the required messaging_product field", () => {
    const payload = {
      object: "whatsapp_business_account",
      entry: [{ id: "123", changes: [{ value: { metadata: {} }, field: "messages" }] }],
    };
    const result = WhatsAppWebhookEntrySchema.safeParse(payload);
    expect(result.success).toBe(false);
  });
});
