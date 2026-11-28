import type { LeadState } from "../validation/schemas";
import type { ChatTurn, ToolResultRecord } from "../ai/types";
import { SHOP_PROFILE } from "./catalog";
import type { AutoRepairSignals } from "./extraction";
import { extractPreferredDropOff } from "./extraction";

export interface RecommendedServiceItem {
  sku: string;
  name: string;
  price: number;
  stock_status: string;
  attributes?: Record<string, string | number | boolean>;
}

const SERVICE_LABELS: Record<string, string> = {
  brakes: "brake service",
  oil_change: "oil change",
  diagnostics: "diagnostic / inspection",
  tires: "tire or alignment service",
  ac_heating: "A/C or heating service",
  maintenance: "maintenance service",
};

export function formatEstimateRange(item: RecommendedServiceItem): string {
  const min = item.attributes?.estimateMin;
  const max = item.attributes?.estimateMax;
  if (typeof min === "number" && typeof max === "number") {
    return `$${min}-$${max}`;
  }
  const low = Math.round(item.price * 0.85);
  const high = Math.round(item.price * 1.15);
  return `$${low}-$${high}`;
}

export function craftAutoGreeting(): string {
  return `Hi! Welcome to ${SHOP_PROFILE.name}. We're open ${SHOP_PROFILE.hours}. I'm the shop's AI service advisor. I can answer service questions, give estimate ranges, and book your drop-off any time, day or night. What can I help with?`;
}

export function craftSafetyHandoffReply(isDiagnosisOnly = false): string {
  if (isDiagnosisOnly) {
    return "I can't diagnose mechanical issues because I'm not a technician. I've passed your message, vehicle details, and our full conversation to our service team, and they'll reply here shortly. If the car feels unsafe to drive, please don't drive it and consider a tow.";
  }
  return "That's a safety question I don't want to guess on. I'm not a technician. I've passed your message, your vehicle details, and our whole conversation to our service team, and they'll reply here shortly. If the car feels unsafe to drive, please don't drive it and consider a tow.";
}

export function craftStandardAutoHandoffReply(): string {
  return "Understood. I've passed your details and our full conversation to our service team at Demo Auto Care, and someone will follow up on this chat shortly.";
}

export function craftBindingQuoteRefusal(state: LeadState, rangeText?: string): string {
  const vehicle = extractCleanVehicle(state.preferred_size);
  const rangePart = rangeText
    ? `For ${vehicle || "your vehicle"}, the typical estimate range is ${rangeText} including parts and labor. `
    : "";
  return `${rangePart}I can only share estimate ranges, never a fixed or binding quote. The final price is always confirmed after our technician inspects the vehicle in person. Would you like to book a drop-off so our team can give you an exact written estimate?`;
}

function extractCleanVehicle(preferredSize?: string): string {
  if (!preferredSize) return "";
  return preferredSize.replace(/\s*-\s*(front pads|rear pads|front & rear pads)/i, "").trim();
}

export function craftAutoClarifyingQuestion(state: LeadState): string {
  if (!state.product_category || state.product_category === "unknown") {
    return "Happy to help! What service does your vehicle need today (brakes, oil change, check engine diagnostic, tires/alignment, A/C, or general maintenance)?";
  }

  const vehicle = extractCleanVehicle(state.preferred_size);
  const hasYear = Boolean(state.preferred_size && /\b(199\d|20[0-2]\d)\b/.test(state.preferred_size));
  const hasPosition = Boolean(state.preferred_size && /\b(front|rear|both)\b/i.test(state.preferred_size));

  if (state.product_category === "brakes") {
    if (!hasYear && !hasPosition) {
      const carRef = vehicle ? `your ${vehicle}` : "your vehicle";
      return `Happy to help with that. What year is ${carRef}, and is it the front pads, rear pads, or both? That way I can give you a realistic estimate range.`;
    }
    if (!hasYear) {
      return `Got it. What year, make, and model is your vehicle so I can share a realistic estimate range?`;
    }
    if (!hasPosition) {
      return `Got it, ${vehicle}. Is it the front pads, rear pads, or both?`;
    }
  } else if (!hasYear) {
    const label = SERVICE_LABELS[state.product_category] ?? state.product_category;
    return `Happy to help with ${label}. What year, make, and model is your vehicle so I can give you a realistic estimate range?`;
  }

  return "Thanks for the details. Would you like to book a drop-off so our technician can take a look?";
}

export function craftAutoEstimateReply(
  state: LeadState,
  recommendations: RecommendedServiceItem[]
): string {
  if (recommendations.length === 0) {
    return "I don't see an exact service match in our standard list for that request. I can pass your vehicle details to our service advisor for an estimate range, or would you like to book an inspection drop-off?";
  }

  const top = recommendations[0];
  const range = formatEstimateRange(top);
  const vehicle = extractCleanVehicle(state.preferred_size);
  const serviceName = top.name.toLowerCase();
  const includes = typeof top.attributes?.includes === "string" ? ` including ${top.attributes.includes}` : "";

  if (vehicle) {
    return `For a ${vehicle}, ${serviceName} typically runs ${range}${includes}. That's an estimate range, not a binding quote. The final price is confirmed after our technician inspects the vehicle. Want to book a drop-off so we can take a look?`;
  }

  return `${top.name} typically runs ${range}${includes}. That's an estimate range, not a binding quote. The final price is confirmed after our technician inspects the vehicle. Want to book a drop-off so we can take a look?`;
}

export function craftDropOffPhonePrompt(preferredTimeText: string, state: LeadState): string {
  const vehicle = extractCleanVehicle(state.preferred_size);
  if (vehicle) {
    return `Great, ${preferredTimeText} for drop-off. What's the best phone number to reach you, and can you confirm the vehicle (${vehicle})?`;
  }
  return `Great, ${preferredTimeText} for drop-off. What's the best phone number to reach you, and what year/make/model vehicle are you bringing in?`;
}

export function craftAutoBookingConfirmation(
  preferredTimeText: string | undefined,
  vehicle: string,
  phone: string | undefined
): string {
  const slot = preferredTimeText || "your requested time";
  const vehiclePart = vehicle ? ` for ${vehicle}` : "";
  const phonePart = phone ? `, contact ${phone}` : "";
  const dayWord = slot.split(",")[0];
  return `Booked: ${slot} drop-off${vehiclePart}${phonePart}. See you ${dayWord}!`;
}

export function findPriorDropOffTime(history: ChatTurn[]): string | undefined {
  for (let i = history.length - 1; i >= 0; i--) {
    const found = extractPreferredDropOff(history[i].content);
    if (found) return found;
  }
  return undefined;
}

export function craftAutoFinalReply(
  state: LeadState,
  signals: AutoRepairSignals,
  toolResults: ToolResultRecord[],
  history: ChatTurn[]
): string {
  const handoff = toolResults.find((t) => t.name === "human_handoff");
  if (handoff) {
    if (signals.isSafetyCritical) return craftSafetyHandoffReply(false);
    if (signals.isDiagnosisRequest) return craftSafetyHandoffReply(true);
    return craftStandardAutoHandoffReply();
  }

  if (signals.isBindingQuoteRequest) {
    const rec = toolResults.find((t) => t.name === "recommend_products");
    const items = (rec?.output as { recommendations?: RecommendedServiceItem[] } | undefined)?.recommendations ?? [];
    return craftBindingQuoteRefusal(state, items[0] ? formatEstimateRange(items[0]) : undefined);
  }

  const appointment = toolResults.find((t) => t.name === "create_appointment");
  if (appointment) {
    const input = appointment.input as { preferred_time_text?: string };
    const slot = input.preferred_time_text ?? signals.preferredDropOffText ?? findPriorDropOffTime(history);
    return craftAutoBookingConfirmation(slot, extractCleanVehicle(state.preferred_size), signals.contactPhone);
  }

  const recommend = toolResults.find((t) => t.name === "recommend_products");
  if (recommend) {
    const output = recommend.output as { recommendations?: RecommendedServiceItem[] };
    return craftAutoEstimateReply(state, output.recommendations ?? []);
  }

  if (signals.preferredDropOffText && !signals.contactPhone) {
    return craftDropOffPhonePrompt(signals.preferredDropOffText, state);
  }

  if (signals.isHoursOrGreeting) {
    return craftAutoGreeting();
  }

  return craftAutoClarifyingQuestion(state);
}
