import type { LeadState } from "../validation/schemas";
import type { ToolResultRecord } from "./types";

const CATEGORY_LABELS: Record<string, string> = {
  sofa: "sofa", bed: "bed", dining_table: "dining table", wardrobe: "wardrobe", office_furniture: "office furniture",
};

export function craftClarifyingQuestion(state: LeadState): string {
  if (!state.product_category) {
    return "Sure — happy to help. What are you shopping for today (sofa, bed, dining table, wardrobe, or office furniture)?";
  }
  const label = CATEGORY_LABELS[state.product_category] ?? state.product_category;
  if (!state.budget_max) return `Got it, a ${label}. What's your approximate budget, and do you have a preferred size?`;
  if (!state.location) return `Thanks. Which city should we deliver to?`;
  if (!state.purchase_timeline || state.purchase_timeline === "unknown") {
    return `Understood. When are you looking to make the purchase — right away, within a couple of weeks, or just exploring for now?`;
  }
  return `Thanks for the details. Let me pull up some options for you.`;
}

export function craftRecommendationText(
  state: LeadState,
  recommendations: Array<{ name: string; price: number; sku: string; stock_status: string }>
): string {
  if (recommendations.length === 0) {
    return "I checked our catalog and don't have an exact match for that right now — could you flex the budget a little, or would you like me to connect you with a team member for other options?";
  }
  const label = state.product_category ? CATEGORY_LABELS[state.product_category] ?? state.product_category : "option";
  const lines = recommendations.map((p, i) => {
    const stockNote = p.stock_status === "out_of_stock" ? " (currently out of stock)" : p.stock_status === "low_stock" ? " (limited stock)" : "";
    return `${i + 1}. ${p.name} — PKR ${p.price.toLocaleString()}${stockNote} [${p.sku}]`;
  });
  return `Got it. I found ${recommendations.length} ${label} option${recommendations.length > 1 ? "s" : ""} for you:\n${lines.join("\n")}\n\nWould you like more details on any of these, or shall I set up a call/showroom visit?`;
}

export function craftAppointmentConfirmation(preferredTimeText?: string): string {
  return preferredTimeText
    ? `Great — I've noted your appointment request for "${preferredTimeText}". Our team will confirm shortly.`
    : `Great — I've logged your appointment request. Could you share a preferred day/time, and the best number to reach you on?`;
}

export function craftHandoffText(): string {
  return "Understood — I'm connecting you with one of our team members who can help further. They'll follow up on this chat shortly.";
}

export function craftFinalReply(state: LeadState, toolResults: ToolResultRecord[]): string {
  const handoff = toolResults.find((t) => t.name === "human_handoff");
  if (handoff) return craftHandoffText();

  const appointment = toolResults.find((t) => t.name === "create_appointment");
  if (appointment) return craftAppointmentConfirmation(undefined);

  const recommend = toolResults.find((t) => t.name === "recommend_products");
  if (recommend) {
    const output = recommend.output as { recommendations?: Array<{ name: string; price: number; sku: string; stock_status: string }> };
    return craftRecommendationText(state, output.recommendations ?? []);
  }

  return craftClarifyingQuestion(state);
}
