import type { LeadState } from "../validation/schemas";

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  sofa: ["sofa", "couch", "settee", "sectional"],
  bed: ["bed", "mattress", "bedframe", "bed frame"],
  dining_table: ["dining table", "dining set", "dinner table"],
  wardrobe: ["wardrobe", "closet", "almari", "cupboard"],
  office_furniture: ["office chair", "office desk", "office table", "workstation", "office furniture"],
};

const TIMELINE_PATTERNS: Array<{ pattern: RegExp; value: LeadState["purchase_timeline"] }> = [
  { pattern: /\btoday\b|\basap\b|\bimmediately\b|\bright away\b|\burgent(ly)?\b/i, value: "immediate" },
  { pattern: /\bthis week\b|\bwithin (a|1) week\b|\b(in )?7 days\b/i, value: "within_1_week" },
  { pattern: /\b(within|in) (2|two) weeks\b|\bnext two weeks\b/i, value: "within_2_weeks" },
  { pattern: /\b(within|in) (a|1|one) month\b|\bnext month\b/i, value: "within_1_month" },
  { pattern: /\bjust (looking|browsing|checking)\b|\bno rush\b|\bnot sure yet\b/i, value: "just_browsing" },
];

const APPOINTMENT_PATTERNS =
  /\b(call me|visit (the |your )?showroom|book (a )?(meeting|appointment|demo)|schedule (a )?(call|visit|demo)|can someone call|i want a demo|arrange a visit)\b/i;

const HUMAN_REQUEST_PATTERNS =
  /\b(talk to (a |an )?(human|person|agent|representative|someone real)|real person|speak to (someone|a human)|connect me to (a )?(human|agent)|this (bot|ai) is (useless|not helping))\b/i;

const FRUSTRATION_PATTERNS =
  /\b(angry|frustrated|ridiculous|unacceptable|scam|terrible service|waste of time|fed up|not happy|very disappointed)\b/i;

const SIZE_PATTERNS: Array<{ pattern: RegExp; value: string }> = [
  { pattern: /\b(1|one)[\s-]?seater\b/i, value: "1-seater" },
  { pattern: /\b(2|two)[\s-]?seater\b/i, value: "2-seater" },
  { pattern: /\b(3|three)[\s-]?seater\b/i, value: "3-seater" },
  { pattern: /\b(4|four)[\s-]?seater\b/i, value: "4-seater" },
  { pattern: /\b(5|five)[\s-]?seater\b/i, value: "5-seater" },
  { pattern: /\bking[\s-]?size\b/i, value: "king" },
  { pattern: /\bqueen[\s-]?size\b/i, value: "queen" },
  { pattern: /\bsingle bed\b/i, value: "single" },
  { pattern: /\bdouble bed\b/i, value: "double" },
  { pattern: /\b(6|six)[\s-]?seater dining\b/i, value: "6-seater" },
];

const KNOWN_LOCATIONS = [
  "karachi","lahore","islamabad","rawalpindi","sukkur","rohri","hyderabad","multan","faisalabad","peshawar","quetta","gujranwala",
];

function extractBudget(text: string): number | undefined {
  const lower = text.toLowerCase();
  const lacMatch = lower.match(/(\d+(?:\.\d+)?)\s*(lac|lakh)/);
  if (lacMatch) return Math.round(parseFloat(lacMatch[1]) * 100_000);
  const kMatch = lower.match(/(\d+(?:\.\d+)?)\s*k\b/);
  if (kMatch) return Math.round(parseFloat(kMatch[1]) * 1000);
  const numMatch = lower.match(/(?:pkr|rs\.?|budget(?: is| of)?)?\s*([\d,]{4,})/);
  if (numMatch) {
    const cleaned = numMatch[1].replace(/,/g, "");
    const n = parseInt(cleaned, 10);
    if (!Number.isNaN(n) && n >= 1000) return n;
  }
  return undefined;
}

function extractCategory(text: string): LeadState["product_category"] | undefined {
  const lower = text.toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((kw) => lower.includes(kw))) return category as LeadState["product_category"];
  }
  return undefined;
}

function extractSize(text: string): string | undefined {
  for (const { pattern, value } of SIZE_PATTERNS) if (pattern.test(text)) return value;
  return undefined;
}

function extractTimeline(text: string): LeadState["purchase_timeline"] | undefined {
  for (const { pattern, value } of TIMELINE_PATTERNS) if (pattern.test(text)) return value;
  return undefined;
}

function extractLocation(text: string): string | undefined {
  const lower = text.toLowerCase();
  for (const city of KNOWN_LOCATIONS) {
    if (lower.includes(city)) return city.charAt(0).toUpperCase() + city.slice(1);
  }
  return undefined;
}

function extractQuantity(text: string): number | undefined {
  const match = text.match(/\b(\d{1,2})\s*(pieces|pcs|units|sets)\b/i);
  if (match) return parseInt(match[1], 10);
  return undefined;
}

export interface ExtractionResult {
  patch: Partial<LeadState>;
  matchedSignals: string[];
}

export function extractLeadSignals(message: string): ExtractionResult {
  const patch: Partial<LeadState> = {};
  const matchedSignals: string[] = [];

  const category = extractCategory(message);
  if (category) { patch.product_category = category; matchedSignals.push(`category:${category}`); }

  const budget = extractBudget(message);
  if (typeof budget === "number") { patch.budget_max = budget; matchedSignals.push(`budget:${budget}`); }

  const size = extractSize(message);
  if (size) { patch.preferred_size = size; matchedSignals.push(`size:${size}`); }

  const timeline = extractTimeline(message);
  if (timeline) { patch.purchase_timeline = timeline; matchedSignals.push(`timeline:${timeline}`); }

  const location = extractLocation(message);
  if (location) { patch.location = location; matchedSignals.push(`location:${location}`); }

  const quantity = extractQuantity(message);
  if (quantity) { patch.quantity = quantity; matchedSignals.push(`quantity:${quantity}`); }

  if (APPOINTMENT_PATTERNS.test(message)) { patch.appointment_interest = true; matchedSignals.push("appointment_interest"); }

  if (HUMAN_REQUEST_PATTERNS.test(message) || FRUSTRATION_PATTERNS.test(message)) {
    patch.wants_human = true;
    matchedSignals.push("wants_human");
  }

  if (category || budget) { patch.intent = "purchase"; matchedSignals.push("intent:purchase"); }
  else if (/\bhow much\b|\bprice\b|\bcost\b|\bavailable\b/i.test(message)) { patch.intent = "inquiry"; matchedSignals.push("intent:inquiry"); }

  return { patch, matchedSignals };
}

export function mergeLeadState(prior: LeadState, patch: Partial<LeadState>): LeadState {
  const merged: LeadState = { ...prior };
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined && value !== null) {
      // @ts-expect-error - dynamic key assignment across a known union of fields
      merged[key] = value;
    }
  }
  return merged;
}
