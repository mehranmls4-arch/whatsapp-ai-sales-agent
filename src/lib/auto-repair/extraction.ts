import type { LeadState } from "../validation/schemas";
import type { AutoRepairCategory } from "./catalog";

const SERVICE_CATEGORY_KEYWORDS: Record<AutoRepairCategory, string[]> = {
  brakes: ["brake", "brakes", "brake pad", "brake pads", "rotor", "rotors", "caliper", "squeaking brakes"],
  oil_change: ["oil change", "oil filter", "synthetic oil", "lube", "motor oil"],
  diagnostics: ["check engine", "diagnostic", "scan", "inspection", "pre-purchase", "code read"],
  tires: ["tire", "tires", "alignment", "wheel balance", "rotation", "flat tire"],
  ac_heating: ["a/c", "ac ", "air conditioning", "air conditioner", "heater", "heating", "blows warm", "blows hot"],
  maintenance: ["battery", "spark plug", "tune-up", "tune up", "coolant", "flush", "belt", "alternator", "starter"],
};

const SAFETY_CRITICAL_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(abs light|brake light|brake warning|brake failure|no brakes|pedal (goes|went) to the floor|shakes? when i brake|shaking when braking|grinding metal)\b/i,
    reason: "Safety-critical brake or ABS concern - requires technician review.",
  },
  {
    pattern: /\b(safe to drive|okay to drive|ok to drive|can i drive it|should i drive|tow truck|need a tow)\b/i,
    reason: "Customer asked whether vehicle is safe to drive - requires technician review.",
  },
  {
    pattern: /\b(smoke|smoking|burning smell|fire|sparks|fuel leak|gas leak|smells like gas|overheating|steam from hood)\b/i,
    reason: "Safety-critical vehicle hazard (smoke, leak, or overheating) - requires technician review.",
  },
  {
    pattern: /\b(steering (locked|failed|gone|loose)|wheel (wobbling|falling off)|airbag light|stalling in traffic|dies while driving)\b/i,
    reason: "Safety-critical drivability or steering concern - requires technician review.",
  },
];

const DIAGNOSIS_REQUEST_PATTERNS =
  /\b(diagnose|diagnosis|what'?s wrong with my car|tell me what'?s broken|is my (engine|transmission|alternator|head gasket) bad)\b/i;

const BINDING_QUOTE_PATTERNS =
  /\b(exact price|exact cost|exact quote|binding quote|fixed price|guarantee(d)? (the )?price|lock in (the )?price|final price now|promise (the )?price)\b/i;

const HOURS_GREETING_PATTERNS =
  /\b(open tomorrow|are you open|what are your hours|business hours|shop hours|when do you open|when do you close|open today|open on saturday|open on sunday)\b/i;

const HUMAN_REQUEST_PATTERNS =
  /\b(talk to (a |an )?(human|person|mechanic|technician|service advisor|manager|someone real)|real person|speak to (someone|a human|a mechanic|a tech)|connect me to (a )?(human|mechanic|team))\b/i;

const FRUSTRATION_PATTERNS =
  /\b(angry|frustrated|ridiculous|unacceptable|scam|terrible service|waste of time|fed up|not happy|very disappointed|ripped off)\b/i;

const DROP_OFF_BOOKING_PATTERNS =
  /\b(book|schedule|drop[\s-]?off|drop it off|bring it in|come in|appointment|monday|tuesday|wednesday|thursday|friday|saturday|tomorrow morning|tomorrow afternoon|this week|next week)\b/i;

const POSITION_PATTERNS: Array<{ pattern: RegExp; value: "front" | "rear" | "both" }> = [
  { pattern: /\b(front and rear|both front and rear|all four|both axles|both)\b/i, value: "both" },
  { pattern: /\b(front pads?|front brakes?|front axle|front)\b/i, value: "front" },
  { pattern: /\b(rear pads?|rear brakes?|back pads?|back brakes?|rear axle|rear)\b/i, value: "rear" },
];

const VEHICLE_MAKES = [
  "honda", "toyota", "ford", "chevy", "chevrolet", "nissan", "hyundai", "kia",
  "jeep", "dodge", "ram", "gmc", "subaru", "mazda", "volkswagen", "vw",
  "bmw", "mercedes", "audi", "lexus", "acura", "buick", "cadillac", "chrysler", "tesla",
];

const VEHICLE_MODELS = [
  "civic", "accord", "cr-v", "crv", "pilot", "odyssey",
  "camry", "corolla", "rav4", "highlander", "tacoma", "tundra", "prius",
  "f-150", "f150", "escape", "explorer", "mustang", "fusion", "edge",
  "silverado", "equinox", "malibu", "tahoe", "traverse", "camaro",
  "altima", "sentra", "rogue", "pathfinder", "maxima",
  "elantra", "sonata", "tucson", "santa fe",
  "optima", "forte", "sorento", "sportage", "telluride",
  "wrangler", "grand cherokee", "cherokee", "charger", "challenger",
  "outback", "forester", "crosstrek", "cx-5", "cx5", "mazda3",
];

const HOUSTON_AREAS = [
  "houston", "katy", "sugar land", "pearland", "pasadena", "cypress",
  "spring", "the woodlands", "humble", "bellaire", "clear lake", "league city",
  "baytown", "missouri city", "stafford", "webster", "memorial", "heights", "midtown",
];

const DAY_TIME_PATTERN =
  /\b((?:mon|tues|wednes|thurs|fri|satur)day|tomorrow|today)(?:\s+(?:at\s+)?(\d{1,2}(?::\d{2})?\s*(?:am|pm)?|morning|afternoon|early))?\b/i;

const US_PHONE_PATTERN = /\b(?:\+?1[\s.-]?)?\(?(\d{3})\)?[\s.-]?(\d{3})[\s.-]?(\d{4})\b/;

export interface AutoRepairSignals {
  patch: Partial<LeadState>;
  matchedSignals: string[];
  isHoursOrGreeting: boolean;
  isSafetyCritical: boolean;
  safetyReason?: string;
  isDiagnosisRequest: boolean;
  isBindingQuoteRequest: boolean;
  vehicleYear?: string;
  vehicleMakeModel?: string;
  brakePosition?: "front" | "rear" | "both";
  preferredDropOffText?: string;
  contactPhone?: string;
}

function titleize(value: string): string {
  return value
    .split(/\s+/)
    .map((part) => (part.length <= 3 && part.toUpperCase() === "CRV" ? "CR-V" : part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()))
    .join(" ");
}

export function extractVehicleInfo(text: string): { year?: string; makeModel?: string } {
  const yearMatch = text.match(/\b(199\d|20[0-2]\d)\b/);
  const year = yearMatch ? yearMatch[1] : undefined;

  const lower = text.toLowerCase();
  const make = VEHICLE_MAKES.find((m) => new RegExp(`\\b${m}\\b`, "i").test(lower));
  const model = VEHICLE_MODELS.find((m) => new RegExp(`\\b${m.replace("-", "[- ]?")}\\b`, "i").test(lower));

  let makeModel: string | undefined;
  if (make && model) {
    makeModel = `${titleize(make)} ${titleize(model)}`;
  } else if (model) {
    makeModel = titleize(model);
  } else if (make) {
    makeModel = titleize(make);
  }

  return { year, makeModel };
}

export function extractBrakePosition(text: string): "front" | "rear" | "both" | undefined {
  for (const entry of POSITION_PATTERNS) {
    if (entry.pattern.test(text)) return entry.value;
  }
  return undefined;
}

export function extractPreferredDropOff(text: string): string | undefined {
  const match = text.match(DAY_TIME_PATTERN);
  if (!match) return undefined;
  const day = titleize(match[1]);
  const rawTime = match[2]?.trim().toLowerCase();
  if (!rawTime || rawTime === "morning") return `${day}, 9:00 AM`;
  if (rawTime === "afternoon") return `${day}, 1:30 PM`;
  if (rawTime === "early") return `${day}, 8:30 AM`;
  return `${day}, ${rawTime.toUpperCase()}`;
}

export function extractUsPhone(text: string): string | undefined {
  const match = text.match(US_PHONE_PATTERN);
  if (!match) return undefined;
  return `${match[1]}-${match[2]}-${match[3]}`;
}

export function buildVehicleSummary(
  priorPreferredSize: string | undefined,
  year: string | undefined,
  makeModel: string | undefined,
  position: "front" | "rear" | "both" | undefined
): string | undefined {
  const existing = priorPreferredSize ?? "";
  const existingYear = existing.match(/\b(199\d|20[0-2]\d)\b/)?.[1];
  const existingPos = existing.match(/\b(front pads|rear pads|front & rear pads)\b/i)?.[1];
  const cleanedModel = existing
    .replace(/\b(199\d|20[0-2]\d)\b/g, "")
    .replace(/\s*-\s*(front pads|rear pads|front & rear pads)/i, "")
    .trim();

  const finalYear = year ?? existingYear;
  const finalModel = makeModel && makeModel.includes(" ")
    ? makeModel
    : makeModel && cleanedModel && cleanedModel.toLowerCase().includes(makeModel.toLowerCase())
      ? cleanedModel
      : makeModel ?? (cleanedModel || undefined);

  const posLabel =
    position === "front"
      ? "front pads"
      : position === "rear"
        ? "rear pads"
        : position === "both"
          ? "front & rear pads"
          : existingPos;

  const vehicleCore = [finalYear, finalModel].filter(Boolean).join(" ").trim();
  if (!vehicleCore && !posLabel) return undefined;
  if (vehicleCore && posLabel) return `${vehicleCore} - ${posLabel}`;
  return vehicleCore || posLabel;
}

export function extractAutoRepairSignals(message: string, priorState?: LeadState): AutoRepairSignals {
  const patch: Partial<LeadState> = {};
  const matchedSignals: string[] = [];
  const lower = message.toLowerCase();

  // 1. Safety-critical & diagnosis checks (highest priority)
  let isSafetyCritical = false;
  let safetyReason: string | undefined;
  for (const item of SAFETY_CRITICAL_PATTERNS) {
    if (item.pattern.test(message)) {
      isSafetyCritical = true;
      safetyReason = item.reason;
      break;
    }
  }
  const isDiagnosisRequest = DIAGNOSIS_REQUEST_PATTERNS.test(message);
  if (isSafetyCritical || isDiagnosisRequest) {
    patch.wants_human = true;
    matchedSignals.push(isSafetyCritical ? "safety_handoff" : "diagnosis_handoff");
  }

  // 2. Binding quote guardrail trigger
  const isBindingQuoteRequest = BINDING_QUOTE_PATTERNS.test(message);
  if (isBindingQuoteRequest) matchedSignals.push("binding_quote_request");

  // 3. Explicit human request or frustration
  if (HUMAN_REQUEST_PATTERNS.test(message) || FRUSTRATION_PATTERNS.test(message)) {
    patch.wants_human = true;
    matchedSignals.push("wants_human");
  }

  // 4. Service category
  for (const [cat, keywords] of Object.entries(SERVICE_CATEGORY_KEYWORDS)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      patch.product_category = cat as AutoRepairCategory;
      matchedSignals.push(`service:${cat}`);
      break;
    }
  }

  // 5. Vehicle & position
  const { year, makeModel } = extractVehicleInfo(message);
  const brakePosition = extractBrakePosition(message);
  const vehicleSummary = buildVehicleSummary(priorState?.preferred_size, year, makeModel, brakePosition);
  if (vehicleSummary && vehicleSummary !== priorState?.preferred_size) {
    patch.preferred_size = vehicleSummary;
    matchedSignals.push(`vehicle:${vehicleSummary}`);
  }

  // 6. Location (Houston metro)
  for (const area of HOUSTON_AREAS) {
    if (lower.includes(area)) {
      patch.location = titleize(area);
      matchedSignals.push(`location:${patch.location}`);
      break;
    }
  }

  // 7. Drop-off time & contact phone (skip drop-off extraction on pure shop-hours questions like "are you open tomorrow?")
  const isHoursQuestion = HOURS_GREETING_PATTERNS.test(message);
  const preferredDropOffText = isHoursQuestion ? undefined : extractPreferredDropOff(message);
  const contactPhone = extractUsPhone(message);
  if (preferredDropOffText) {
    matchedSignals.push(`drop_off:${preferredDropOffText}`);
    patch.purchase_timeline = /\btoday\b|\btomorrow\b/i.test(message) ? "immediate" : "within_1_week";
  }
  if (contactPhone) {
    matchedSignals.push(`phone:${contactPhone}`);
  }

  if (!isSafetyCritical && !isDiagnosisRequest && !isHoursQuestion && (DROP_OFF_BOOKING_PATTERNS.test(message) || Boolean(contactPhone))) {
    patch.appointment_interest = true;
    matchedSignals.push("appointment_interest");
  }

  // 8. Intent
  if (patch.product_category || patch.appointment_interest) {
    patch.intent = "purchase";
  } else if (/\bhow much\b|\bprice\b|\bcost\b|\bestimate\b|\bquote\b/i.test(message)) {
    patch.intent = "inquiry";
  }

  const isHoursOrGreeting =
    HOURS_GREETING_PATTERNS.test(message) ||
    (/^\s*(hi|hello|hey|good morning|good afternoon|good evening)\b/i.test(message) && matchedSignals.length === 0);

  return {
    patch,
    matchedSignals,
    isHoursOrGreeting,
    isSafetyCritical,
    safetyReason: safetyReason ?? (isDiagnosisRequest ? "Customer asked for a mechanical diagnosis - requires technician review." : undefined),
    isDiagnosisRequest,
    isBindingQuoteRequest,
    vehicleYear: year,
    vehicleMakeModel: makeModel,
    brakePosition,
    preferredDropOffText,
    contactPhone,
  };
}
