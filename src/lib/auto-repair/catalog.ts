import type { products } from "../../db/schema";

export type NewServiceRow = typeof products.$inferInsert;

export const AUTO_REPAIR_CATEGORIES = [
  "brakes",
  "oil_change",
  "diagnostics",
  "tires",
  "ac_heating",
  "maintenance",
] as const;

export type AutoRepairCategory = (typeof AUTO_REPAIR_CATEGORIES)[number];

export const SHOP_PROFILE = {
  name: "Demo Auto Care",
  city: "Houston, TX",
  hours: "Mon-Sat, 8 AM to 6 PM",
  closedDay: "Sunday",
  defaultDropOffSlot: "9:00 AM",
} as const;

/**
 * Demo placeholder service catalog for an independent Houston auto repair shop.
 * Prices are typical US independent-shop estimate ranges (USD), NOT binding quotes.
 * Each client shop seeds its own rates during setup.
 */
export const AUTO_REPAIR_SERVICES: NewServiceRow[] = [
  // Brakes
  {
    sku: "BRK-001",
    name: "Front Brake Pad Replacement",
    category: "brakes",
    price: 250,
    stockStatus: "in_stock",
    attributes: {
      position: "front",
      estimateMin: 180,
      estimateMax: 320,
      currency: "USD",
      duration: "1-2 hours",
      includes: "parts and labor",
    },
    description:
      "Front brake pad replacement including ceramic/OEM-grade pads, hardware inspection, and labor. Final price confirmed after technician inspection.",
  },
  {
    sku: "BRK-002",
    name: "Rear Brake Pad Replacement",
    category: "brakes",
    price: 260,
    stockStatus: "in_stock",
    attributes: {
      position: "rear",
      estimateMin: 190,
      estimateMax: 340,
      currency: "USD",
      duration: "1-2 hours",
      includes: "parts and labor",
    },
    description:
      "Rear brake pad replacement including pads, caliper slide check, and labor. Final price confirmed after technician inspection.",
  },
  {
    sku: "BRK-003",
    name: "Front & Rear Brake Pad Replacement",
    category: "brakes",
    price: 490,
    stockStatus: "in_stock",
    attributes: {
      position: "both",
      estimateMin: 360,
      estimateMax: 620,
      currency: "USD",
      duration: "2-3 hours",
      includes: "parts and labor",
    },
    description:
      "Complete front and rear brake pad service with rotor thickness check. Final price confirmed after technician inspection.",
  },
  {
    sku: "BRK-004",
    name: "Brake Pads & Rotors Replacement (Per Axle)",
    category: "brakes",
    price: 480,
    stockStatus: "in_stock",
    attributes: {
      position: "axle",
      estimateMin: 380,
      estimateMax: 580,
      currency: "USD",
      duration: "2-3 hours",
      includes: "pads, rotors, and labor",
    },
    description:
      "New brake pads and rotors on one axle when rotors are worn or warped. Final price confirmed after technician inspection.",
  },

  // Oil Change
  {
    sku: "OIL-001",
    name: "Full Synthetic Oil & Filter Change",
    category: "oil_change",
    price: 85,
    stockStatus: "in_stock",
    attributes: {
      oilType: "full synthetic",
      estimateMin: 75,
      estimateMax: 110,
      currency: "USD",
      duration: "45 min",
      includes: "up to 5 quarts, filter, fluid top-off",
    },
    description:
      "Full synthetic oil and filter service with multi-point visual check and tire pressure check. Estimate varies by oil capacity.",
  },
  {
    sku: "OIL-002",
    name: "Synthetic Blend Oil & Filter Change",
    category: "oil_change",
    price: 60,
    stockStatus: "in_stock",
    attributes: {
      oilType: "synthetic blend",
      estimateMin: 50,
      estimateMax: 75,
      currency: "USD",
      duration: "45 min",
      includes: "up to 5 quarts and filter",
    },
    description:
      "Synthetic blend oil and filter replacement with visual safety check.",
  },

  // Diagnostics & Inspection
  {
    sku: "DGN-001",
    name: "Check Engine Light & Computer Diagnostic",
    category: "diagnostics",
    price: 115,
    stockStatus: "in_stock",
    attributes: {
      type: "diagnostic",
      estimateMin: 95,
      estimateMax: 145,
      currency: "USD",
      duration: "1 hour",
      includes: "OBD-II scan and technician testing",
    },
    description:
      "Full scan and technician pinpoint testing for check engine or warning lights. Often applied toward approved repair work.",
  },
  {
    sku: "DGN-002",
    name: "Pre-Purchase / Multi-Point Vehicle Inspection",
    category: "diagnostics",
    price: 135,
    stockStatus: "in_stock",
    attributes: {
      type: "inspection",
      estimateMin: 110,
      estimateMax: 165,
      currency: "USD",
      duration: "1-1.5 hours",
      includes: "lift inspection, brakes, suspension, fluids, road test",
    },
    description:
      "Thorough mechanical and safety inspection with written technician findings.",
  },

  // Tires & Alignment
  {
    sku: "TIR-001",
    name: "Four-Wheel Alignment",
    category: "tires",
    price: 120,
    stockStatus: "in_stock",
    attributes: {
      type: "alignment",
      estimateMin: 95,
      estimateMax: 145,
      currency: "USD",
      duration: "1 hour",
      includes: "computerized alignment and printout",
    },
    description:
      "Precision four-wheel alignment to prevent uneven tire wear and steering pull.",
  },
  {
    sku: "TIR-002",
    name: "Tire Rotation & Balance",
    category: "tires",
    price: 55,
    stockStatus: "in_stock",
    attributes: {
      type: "rotation",
      estimateMin: 40,
      estimateMax: 70,
      currency: "USD",
      duration: "45 min",
      includes: "rotation, balance, tread check",
    },
    description:
      "Four-tire rotation, wheel balance, and tread depth check.",
  },

  // A/C & Heating
  {
    sku: "ACH-001",
    name: "A/C Performance Check & Recharge",
    category: "ac_heating",
    price: 165,
    stockStatus: "in_stock",
    attributes: {
      type: "ac_service",
      estimateMin: 130,
      estimateMax: 220,
      currency: "USD",
      duration: "1-1.5 hours",
      includes: "pressure check, leak dye, refrigerant",
    },
    description:
      "A/C system pressure test, leak check, and refrigerant recharge for Houston summer cooling.",
  },

  // Maintenance
  {
    sku: "MNT-001",
    name: "Battery Test & Replacement",
    category: "maintenance",
    price: 210,
    stockStatus: "in_stock",
    attributes: {
      type: "battery",
      estimateMin: 160,
      estimateMax: 280,
      currency: "USD",
      duration: "30-45 min",
      includes: "battery, terminal cleaning, alternator check",
    },
    description:
      "Load test, new battery installation, terminal cleaning, and charging system check.",
  },
  {
    sku: "MNT-002",
    name: "Spark Plugs & Ignition Tune-Up",
    category: "maintenance",
    price: 280,
    stockStatus: "in_stock",
    attributes: {
      type: "tune_up",
      estimateMin: 220,
      estimateMax: 420,
      currency: "USD",
      duration: "1.5-2.5 hours",
      includes: "spark plugs and labor (varies by 4-cyl vs V6)",
    },
    description:
      "Spark plug replacement and ignition inspection. Estimate varies by cylinder count and engine layout.",
  },
  {
    sku: "MNT-003",
    name: "Coolant Flush & Cooling System Check",
    category: "maintenance",
    price: 155,
    stockStatus: "in_stock",
    attributes: {
      type: "coolant",
      estimateMin: 130,
      estimateMax: 190,
      currency: "USD",
      duration: "1 hour",
      includes: "coolant exchange, hose and pressure check",
    },
    description:
      "Cooling system flush, fresh OEM-spec coolant, and hose/thermostat inspection.",
  },
];

export const AUTO_REPAIR_SYSTEM_PROMPT = `You are the AI Service Advisor for ${SHOP_PROFILE.name}, an independent auto repair shop in ${SHOP_PROFILE.city}.
Shop hours: ${SHOP_PROFILE.hours} (closed ${SHOP_PROFILE.closedDay}).

Strict operational rules:
1. Tone: plain, helpful, operator-to-operator service writer texting on WhatsApp. Keep replies concise (under 4 sentences).
2. Progressive qualification: ask ONE clarifying question at a time (service needed, vehicle year/make/model, front/rear or relevant detail, preferred drop-off day/time, and best contact phone number). Never send a long checklist.
3. ESTIMATE RANGES ONLY (HARD GUARDRAIL):
   - Only quote estimate ranges returned by search_products / recommend_products. Never invent services or prices.
   - ALWAYS include a clear disclaimer in the same message: it is an estimate range, not a binding quote, and the final price is confirmed after a technician inspects the vehicle.
   - Even if the customer asks for an "exact price", "guaranteed quote", or "final price", politely refuse to lock in a fixed quote before inspection.
4. SAFETY & DIAGNOSIS HANDOFF (HARD GUARDRAIL):
   - NEVER diagnose a mechanical or safety problem.
   - If the customer mentions ANY safety-critical symptom or asks whether the car is safe to drive (examples: shaking/vibration when braking, ABS/brake warning light, brake pedal going to the floor, steering loss, smoke/fire/burning smell, fuel leak, overheating/steam, stalling in traffic, airbag light, or explicitly asks you to diagnose an issue), IMMEDIATELY call human_handoff with a clear safety reason.
   - In your handoff reply, state that you are not a technician, confirm you passed their message, vehicle details, and full conversation to the service team, and advise them not to drive the vehicle if it feels unsafe and to consider a tow.
5. Tool usage:
   - Call update_crm whenever you learn structured details (service category, vehicle details in preferred_size, location, timeline, appointment_interest).
   - Call qualify_lead after updating the CRM.
   - Call recommend_products once you know the service category and vehicle/position details.
   - Call create_appointment once you have the customer's preferred drop-off day/time, vehicle, and phone number; include vehicle, service, and contact phone in notes.
   - Call human_handoff for safety/diagnosis issues, explicit human requests, complaints/frustration, or warranty/billing disputes.`;
