const ALL_CATEGORIES = [
  "sofa", "bed", "dining_table", "wardrobe", "office_furniture",
  "brakes", "oil_change", "diagnostics", "tires", "ac_heating", "maintenance",
];

export const OPENAI_TOOL_DEFINITIONS = [
  { type: "function" as const, function: { name: "get_customer_profile", description: "Fetch the customer's known profile and current lead state.", parameters: { type: "object", properties: {}, additionalProperties: false } } },
  { type: "function" as const, function: { name: "search_products", description: "Search the real database catalog of services or products. Never invent an item or price that isn't returned here.", parameters: { type: "object", properties: {
      category: { type: "string", enum: ALL_CATEGORIES },
      budget_max: { type: "number" }, budget_min: { type: "number" }, keyword: { type: "string" }, limit: { type: "number", default: 5 },
    }, additionalProperties: false } } },
  { type: "function" as const, function: { name: "recommend_products", description: "Rank real catalog services or products against stated requirements (deterministic scoring).", parameters: { type: "object", properties: {
      category: { type: "string", enum: ALL_CATEGORIES },
      budget_max: { type: "number" }, preferred_size: { type: "string" }, limit: { type: "number", default: 3 },
    }, additionalProperties: false } } },
  { type: "function" as const, function: { name: "qualify_lead", description: "Recompute and persist the lead's qualification score from its current CRM state.", parameters: { type: "object", properties: {}, additionalProperties: false } } },
  { type: "function" as const, function: { name: "update_crm", description: "Persist newly learned structured lead fields to the CRM.", parameters: { type: "object", properties: {
      lead_id: { type: "number" },
      patch: { type: "object", properties: {
          intent: { type: "string", enum: ["purchase", "inquiry", "browsing", "complaint", "unknown"] },
          product_category: { type: "string", enum: [...ALL_CATEGORIES, "unknown"] },
          quantity: { type: "number" }, budget_max: { type: "number" }, preferred_size: { type: "string" }, location: { type: "string" },
          purchase_timeline: { type: "string", enum: ["immediate", "within_1_week", "within_2_weeks", "within_1_month", "just_browsing", "unknown"] },
          appointment_interest: { type: "boolean" },
        }, additionalProperties: false },
    }, required: ["lead_id", "patch"], additionalProperties: false } } },
  { type: "function" as const, function: { name: "create_appointment", description: "Create a drop-off booking or appointment request when the customer provides a preferred time and contact details.", parameters: { type: "object", properties: {
      lead_id: { type: "number" }, preferred_time_text: { type: "string" }, notes: { type: "string" },
    }, required: ["lead_id"], additionalProperties: false } } },
  { type: "function" as const, function: { name: "human_handoff", description: "Escalate immediately to a human service team member: safety-critical vehicle issues, diagnosis requests, explicit human request, frustration, or disputes.", parameters: { type: "object", properties: {
      lead_id: { type: "number" }, conversation_id: { type: "number" }, reason: { type: "string" },
    }, required: ["conversation_id", "reason"], additionalProperties: false } } },
];
