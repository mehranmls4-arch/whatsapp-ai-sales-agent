import "dotenv/config";
import { db } from "../src/db/client";
import {
  appointments,
  automationRules,
  conversations,
  customers,
  followUps,
  handoffs,
  leadActivities,
  leads,
  messages,
  products,
} from "../src/db/schema";

type NewProduct = typeof products.$inferInsert;

const PRODUCTS: NewProduct[] = [
  // Sofas
  { sku: "SOF-001", name: "Milano 3-Seater Fabric Sofa", category: "sofa", price: 145000, stockStatus: "in_stock", attributes: { size: "3-seater", material: "fabric", color: "charcoal grey" }, description: "A compact 3-seater sofa with a solid pine frame and high-density foam cushions, upholstered in stain-resistant charcoal fabric." },
  { sku: "SOF-002", name: "Verona 3-Seater Leatherette Sofa", category: "sofa", price: 168000, stockStatus: "in_stock", attributes: { size: "3-seater", material: "leatherette", color: "tan brown" }, description: "A classic tan leatherette sofa with rolled arms and turned wooden legs — a timeless living-room centerpiece." },
  { sku: "SOF-003", name: "Bergamo 5-Seater Sectional", category: "sofa", price: 289000, stockStatus: "low_stock", attributes: { size: "5-seater", material: "fabric", color: "beige" }, description: "An L-shaped 5-seater sectional with a chaise, ideal for larger living rooms hosting family gatherings." },
  { sku: "SOF-004", name: "Como 2-Seater Loveseat", category: "sofa", price: 98000, stockStatus: "in_stock", attributes: { size: "2-seater", material: "fabric", color: "mustard yellow" }, description: "A compact loveseat that fits small apartments and reading corners without compromising on comfort." },
  { sku: "SOF-005", name: "Palermo 3-Seater Sofa (Budget)", category: "sofa", price: 79000, stockStatus: "in_stock", attributes: { size: "3-seater", material: "fabric", color: "navy blue" }, description: "An entry-level 3-seater sofa with a sturdy wooden frame — great value for first-time furnishers." },
  { sku: "SOF-006", name: "Toscana 4-Seater Sofa", category: "sofa", price: 210000, stockStatus: "out_of_stock", attributes: { size: "4-seater", material: "velvet", color: "emerald green" }, description: "A statement velvet 4-seater sofa with brass-finished legs. Currently restocking." },
  // Beds
  { sku: "BED-001", name: "Siena King-Size Bed with Storage", category: "bed", price: 175000, stockStatus: "in_stock", attributes: { size: "king", material: "engineered wood", storage: true }, description: "A king-size bed with hydraulic storage underneath, finished in a warm walnut veneer." },
  { sku: "BED-002", name: "Amalfi Queen-Size Bed", category: "bed", price: 132000, stockStatus: "in_stock", attributes: { size: "queen", material: "sheesham wood" }, description: "A solid sheesham-wood queen bed with a panel headboard and a natural matte finish." },
  { sku: "BED-003", name: "Capri Single Bed", category: "bed", price: 62000, stockStatus: "in_stock", attributes: { size: "single", material: "engineered wood" }, description: "A space-saving single bed suited to children's rooms or guest bedrooms." },
  { sku: "BED-004", name: "Trento Double Bed", category: "bed", price: 89000, stockStatus: "in_stock", attributes: { size: "double", material: "engineered wood" }, description: "A minimalist double bed with a low-profile frame, popular in modern bedroom setups." },
  { sku: "BED-005", name: "Positano King-Size Bed (Premium)", category: "bed", price: 245000, stockStatus: "low_stock", attributes: { size: "king", material: "solid teak" }, description: "A premium solid-teak king bed with a carved headboard — a long-term investment piece." },
  // Dining tables
  { sku: "DIN-001", name: "Firenze 6-Seater Dining Set", category: "dining_table", price: 168000, stockStatus: "in_stock", attributes: { size: "6-seater", material: "engineered wood + fabric chairs" }, description: "A 6-seater dining set with a scratch-resistant table top and cushioned chairs." },
  { sku: "DIN-002", name: "Napoli 4-Seater Dining Set", category: "dining_table", price: 98000, stockStatus: "in_stock", attributes: { size: "4-seater", material: "sheesham wood" }, description: "A compact 4-seater solid-wood dining set suited to apartments and smaller dining areas." },
  { sku: "DIN-003", name: "Lucca 8-Seater Dining Set", category: "dining_table", price: 285000, stockStatus: "low_stock", attributes: { size: "8-seater", material: "solid teak" }, description: "A grand 8-seater teak dining set for large families and frequent hosting." },
  { sku: "DIN-004", name: "Genoa 4-Seater Glass Top Dining Set", category: "dining_table", price: 132000, stockStatus: "in_stock", attributes: { size: "4-seater", material: "glass + metal" }, description: "A modern tempered-glass dining set with a powder-coated metal base." },
  // Wardrobes
  { sku: "WAR-001", name: "Torino 3-Door Wardrobe", category: "wardrobe", price: 118000, stockStatus: "in_stock", attributes: { size: "3-door", material: "engineered wood" }, description: "A spacious 3-door wardrobe with a full-length mirror panel and internal shelving." },
  { sku: "WAR-002", name: "Modena 2-Door Wardrobe", category: "wardrobe", price: 78000, stockStatus: "in_stock", attributes: { size: "2-door", material: "engineered wood" }, description: "A compact 2-door wardrobe that fits smaller bedrooms without sacrificing storage." },
  { sku: "WAR-003", name: "Bari Sliding-Door Wardrobe", category: "wardrobe", price: 165000, stockStatus: "in_stock", attributes: { size: "4-door sliding", material: "engineered wood" }, description: "A sliding-door wardrobe that saves floor clearance — popular for smaller bedrooms." },
  { sku: "WAR-004", name: "Padova Walk-In Wardrobe Unit", category: "wardrobe", price: 320000, stockStatus: "out_of_stock", attributes: { size: "modular walk-in", material: "engineered wood" }, description: "A modular walk-in wardrobe system for master bedrooms. Currently restocking." },
  // Office furniture
  { sku: "OFF-001", name: "Execuline Office Desk", category: "office_furniture", price: 68000, stockStatus: "in_stock", attributes: { type: "desk", material: "engineered wood" }, description: "A 4-foot office desk with a built-in cable-management drawer." },
  { sku: "OFF-002", name: "Execuline Ergonomic Office Chair", category: "office_furniture", price: 42000, stockStatus: "in_stock", attributes: { type: "chair", material: "mesh + foam" }, description: "An ergonomic mesh-back office chair with adjustable lumbar support and armrests." },
  { sku: "OFF-003", name: "Studio Compact Workstation", category: "office_furniture", price: 55000, stockStatus: "in_stock", attributes: { type: "workstation", material: "engineered wood" }, description: "A compact home-office workstation with an integrated shelf, suited to small rooms." },
  { sku: "OFF-004", name: "BoardRoom 6-Seater Conference Table", category: "office_furniture", price: 195000, stockStatus: "low_stock", attributes: { type: "conference table", material: "engineered wood" }, description: "A 6-seater conference table for small meeting rooms and startup offices." },
];

async function main() {
  console.log("Seeding NovaHome demo data...");

  await db.delete(products);
  await db.insert(products).values(PRODUCTS);
  console.log(`Inserted ${PRODUCTS.length} products.`);

  await db.delete(automationRules);
  await db.insert(automationRules).values([
    { name: "Notify on qualified lead", trigger: "lead_qualified", action: "notify_human", config: {}, enabled: true },
    { name: "Notify on high-value lead", trigger: "high_value_lead", action: "notify_human", config: { scoreThreshold: 85 }, enabled: true },
    { name: "Notify on appointment request", trigger: "appointment_requested", action: "notify_human", config: {}, enabled: true },
    { name: "Notify on human handoff request", trigger: "human_requested", action: "notify_human", config: {}, enabled: true },
    {
      name: "Follow up after 60 minutes of silence",
      trigger: "no_response",
      action: "schedule_follow_up",
      config: { delayMinutes: 60, message: "Hi! Just checking in — would you like help finding the right piece, or have any questions about the options we discussed?" },
      enabled: true,
    },
    { name: "Track product inquiries", trigger: "product_inquiry", action: "update_stage", config: {}, enabled: true },
  ]);
  console.log("Inserted 6 automation rules.");

  // ---- Demo conversations / leads across the pipeline ----

  // 1) A fresh, unqualified lead
  const [cust1] = await db.insert(customers).values({ whatsappNumber: "+923001234567", name: "Ahmed Raza", location: "Karachi" }).returning();
  const [conv1] = await db.insert(conversations).values({ customerId: cust1.id, status: "active" }).returning();
  await db.insert(messages).values([
    { conversationId: conv1.id, direction: "inbound", sender: "customer", content: "Hi, do you have sofas?" },
    { conversationId: conv1.id, direction: "outbound", sender: "ai_agent", content: "Yes! What size are you looking for, and what's your approximate budget?" },
  ]);
  const [lead1] = await db.insert(leads).values({
    customerId: cust1.id, conversationId: conv1.id, intent: "inquiry", productCategory: "sofa",
    stage: "new", score: 20, scoreFactors: { clear_product_requirement: 20 },
    lastCustomerMessageAt: new Date(Date.now() - 5 * 60_000),
  }).returning();
  await db.insert(leadActivities).values({ leadId: lead1.id, type: "created", description: "Lead created from first WhatsApp message." });

  // 2) A qualified, hot lead with a recommendation already shown
  const [cust2] = await db.insert(customers).values({ whatsappNumber: "+923007654321", name: "Sana Khan", location: "Lahore" }).returning();
  const [conv2] = await db.insert(conversations).values({ customerId: cust2.id, status: "active" }).returning();
  await db.insert(messages).values([
    { conversationId: conv2.id, direction: "inbound", sender: "customer", content: "I need a 3 seater sofa under 150k, in Lahore, need it within a week" },
    { conversationId: conv2.id, direction: "outbound", sender: "ai_agent", content: "Got it. I found 2 options:\n1. Milano 3-Seater Fabric Sofa — PKR 145,000 [SOF-001]\n2. Palermo 3-Seater Sofa (Budget) — PKR 79,000 [SOF-005]\n\nWould you like more details, or shall I set up a call?" },
  ]);
  const [lead2] = await db.insert(leads).values({
    customerId: cust2.id, conversationId: conv2.id, intent: "purchase", productCategory: "sofa",
    budgetMax: 150000, location: "Lahore", purchaseTimeline: "within_1_week",
    stage: "qualified", score: 77,
    scoreFactors: { clear_product_requirement: 20, budget_specified: 10, budget_realistic: 5, timeline_within_1_week: 15, location_serviceable: 10, engagement: 10, appointment_interest: 0 },
    aiSummary: "Customer wants a 3-seater sofa under PKR 150,000 in Lahore, purchasing within a week. High buying intent.",
    lastCustomerMessageAt: new Date(Date.now() - 15 * 60_000),
  }).returning();
  await db.insert(leadActivities).values([
    { leadId: lead2.id, type: "created", description: "Lead created from first WhatsApp message." },
    { leadId: lead2.id, type: "qualification", description: "Lead score recalculated: 77/100 (qualified)." },
  ]);

  // 3) A lead that requested an appointment
  const [cust3] = await db.insert(customers).values({ whatsappNumber: "+923331112233", name: "Bilal Sheikh", location: "Islamabad" }).returning();
  const [conv3] = await db.insert(conversations).values({ customerId: cust3.id, status: "active" }).returning();
  await db.insert(messages).values([
    { conversationId: conv3.id, direction: "inbound", sender: "customer", content: "I want a king size bed, can someone call me tomorrow?" },
    { conversationId: conv3.id, direction: "outbound", sender: "ai_agent", content: "Great — I've logged your appointment request. Could you share a preferred day/time, and the best number to reach you on?" },
  ]);
  const [lead3] = await db.insert(leads).values({
    customerId: cust3.id, conversationId: conv3.id, intent: "purchase", productCategory: "bed",
    location: "Islamabad", appointmentInterest: true, stage: "appointment", score: 55,
    scoreFactors: { clear_product_requirement: 20, location_serviceable: 10, appointment_interest: 15, engagement: 10 },
    lastCustomerMessageAt: new Date(Date.now() - 3 * 60 * 60_000),
  }).returning();
  await db.insert(appointments).values({ leadId: lead3.id, customerId: cust3.id, preferredTimeText: "Tomorrow afternoon", status: "pending" });
  await db.insert(leadActivities).values([
    { leadId: lead3.id, type: "created", description: "Lead created from first WhatsApp message." },
    { leadId: lead3.id, type: "appointment_requested", description: 'Appointment requested for "Tomorrow afternoon".' },
  ]);

  // 4) A handed-off, frustrated lead
  const [cust4] = await db.insert(customers).values({ whatsappNumber: "+923219998877", name: "Fatima Noor", location: "Karachi" }).returning();
  const [conv4] = await db.insert(conversations).values({ customerId: cust4.id, status: "handoff" }).returning();
  await db.insert(messages).values([
    { conversationId: conv4.id, direction: "inbound", sender: "customer", content: "My delivery is 2 weeks late, I want to speak to a real person right now" },
    { conversationId: conv4.id, direction: "outbound", sender: "system", content: "Understood — I'm connecting you with one of our team members who can help further. They'll follow up on this chat shortly." },
  ]);
  const [lead4] = await db.insert(leads).values({
    customerId: cust4.id, conversationId: conv4.id, intent: "complaint", stage: "proposal", score: 30,
    lastCustomerMessageAt: new Date(Date.now() - 30 * 60_000),
  }).returning();
  await db.insert(handoffs).values({ leadId: lead4.id, conversationId: conv4.id, reason: "Customer explicitly asked for a human or showed frustration.", status: "open" });
  await db.insert(leadActivities).values({ leadId: lead4.id, type: "human_handoff", description: "Escalated to human: delivery delay complaint." });

  // 5) A won deal
  const [cust5] = await db.insert(customers).values({ whatsappNumber: "+923451237890", name: "Usman Tariq", location: "Sukkur" }).returning();
  const [conv5] = await db.insert(conversations).values({ customerId: cust5.id, status: "closed" }).returning();
  const [lead5] = await db.insert(leads).values({
    customerId: cust5.id, conversationId: conv5.id, intent: "purchase", productCategory: "dining_table",
    budgetMax: 100000, location: "Sukkur", purchaseTimeline: "immediate", stage: "won", score: 90,
    lastCustomerMessageAt: new Date(Date.now() - 5 * 24 * 60 * 60_000),
  }).returning();
  await db.insert(leadActivities).values({ leadId: lead5.id, type: "created", description: "Lead created from first WhatsApp message." });

  // 6) A pending follow-up demo
  await db.insert(followUps).values({
    leadId: lead1.id,
    scheduledFor: new Date(Date.now() + 60 * 60_000),
    status: "pending",
    message: "Hi Ahmed! Just checking whether you'd like help finding the right sofa for your living room.",
  });

  console.log("Seeded 5 demo customers/leads across the pipeline, plus 1 pending follow-up.");
  console.log("Done.");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
