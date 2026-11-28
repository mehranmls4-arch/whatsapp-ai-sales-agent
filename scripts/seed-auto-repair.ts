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
import { AUTO_REPAIR_SERVICES } from "../src/lib/auto-repair/catalog";

async function main() {
  console.log("Seeding Demo Auto Care (Houston, TX) demo data...");

  await db.delete(products);
  await db.insert(products).values(AUTO_REPAIR_SERVICES);
  console.log(`Inserted ${AUTO_REPAIR_SERVICES.length} auto repair services.`);

  await db.delete(automationRules);
  await db.insert(automationRules).values([
    { name: "Notify service writer on qualified lead", trigger: "lead_qualified", action: "notify_human", config: {}, enabled: true },
    { name: "Notify on high-value repair lead", trigger: "high_value_lead", action: "notify_human", config: { scoreThreshold: 85 }, enabled: true },
    { name: "Notify on drop-off booking request", trigger: "appointment_requested", action: "notify_human", config: {}, enabled: true },
    { name: "Urgent alert on safety / human handoff", trigger: "human_requested", action: "notify_human", config: {}, enabled: true },
    {
      name: "Service reminder (configured rule - manual demo tick)",
      trigger: "no_response",
      action: "schedule_follow_up",
      config: {
        delayMinutes: 60,
        message: "Hi! Friendly reminder from Demo Auto Care: let us know if you'd like to confirm or reschedule your drop-off.",
      },
      enabled: true,
    },
    { name: "Track service inquiries", trigger: "product_inquiry", action: "update_stage", config: {}, enabled: true },
  ]);
  console.log("Inserted 6 auto repair automation rules.");

  // Fictional US 555-01xx demo numbers only (never real customer numbers)
  const [cust1] = await db
    .insert(customers)
    .values({ whatsappNumber: "+17135550111", name: "Marcus Hill", location: "Houston" })
    .onConflictDoNothing()
    .returning();

  if (cust1) {
    const [conv1] = await db.insert(conversations).values({ customerId: cust1.id, status: "active" }).returning();
    await db.insert(messages).values([
      { conversationId: conv1.id, direction: "inbound", sender: "customer", content: "Hi, how much is a full synthetic oil change for a 2020 Toyota Camry?" },
      {
        conversationId: conv1.id,
        direction: "outbound",
        sender: "ai_agent",
        content: "For a 2020 Toyota Camry, full synthetic oil & filter change typically runs $75-$110 including up to 5 quarts, filter, fluid top-off. That's an estimate range, not a binding quote. The final price is confirmed after our technician inspects the vehicle. Want to book a drop-off so we can take a look?",
      },
    ]);
    const [lead1] = await db.insert(leads).values({
      customerId: cust1.id,
      conversationId: conv1.id,
      intent: "purchase",
      productCategory: "oil_change",
      preferredSize: "2020 Toyota Camry",
      location: "Houston",
      stage: "contacted",
      score: 40,
      scoreFactors: { clear_product_requirement: 20, location_serviceable: 10, engagement: 10 },
      lastCustomerMessageAt: new Date(Date.now() - 20 * 60_000),
    }).returning();
    await db.insert(leadActivities).values({ leadId: lead1.id, type: "created", description: "Lead created from WhatsApp service inquiry." });

    await db.insert(followUps).values({
      leadId: lead1.id,
      scheduledFor: new Date(Date.now() + 60 * 60_000),
      status: "pending",
      message: "Hi Marcus! Friendly reminder from Demo Auto Care: reply here if you'd like to book your 2020 Toyota Camry oil change drop-off.",
    });
  }

  const [cust2] = await db
    .insert(customers)
    .values({ whatsappNumber: "+17135550122", name: "Elena Morales", location: "Katy" })
    .onConflictDoNothing()
    .returning();

  if (cust2) {
    const [conv2] = await db.insert(conversations).values({ customerId: cust2.id, status: "active" }).returning();
    await db.insert(messages).values([
      { conversationId: conv2.id, direction: "inbound", sender: "customer", content: "Can I drop off my 2019 Ford F-150 Friday morning for an A/C check? 713-555-0122" },
      { conversationId: conv2.id, direction: "outbound", sender: "ai_agent", content: "Booked: Friday, 9:00 AM drop-off for 2019 Ford F-150, contact 713-555-0122. See you Friday!" },
    ]);
    const [lead2] = await db.insert(leads).values({
      customerId: cust2.id,
      conversationId: conv2.id,
      intent: "purchase",
      productCategory: "ac_heating",
      preferredSize: "2019 Ford F-150",
      location: "Katy",
      purchaseTimeline: "within_1_week",
      appointmentInterest: true,
      stage: "appointment",
      score: 70,
      scoreFactors: { clear_product_requirement: 20, timeline_within_1_week: 15, location_serviceable: 10, appointment_interest: 15, engagement: 10 },
      lastCustomerMessageAt: new Date(Date.now() - 2 * 60 * 60_000),
    }).returning();
    await db.insert(appointments).values({
      leadId: lead2.id,
      customerId: cust2.id,
      preferredTimeText: "Friday, 9:00 AM",
      notes: "Vehicle: 2019 Ford F-150 | Service: ac_heating | Contact: 713-555-0122",
      status: "pending",
    });
    await db.insert(leadActivities).values([
      { leadId: lead2.id, type: "created", description: "Lead created from WhatsApp service inquiry." },
      { leadId: lead2.id, type: "appointment_requested", description: 'Drop-off requested for "Friday, 9:00 AM".' },
    ]);
  }

  const [cust3] = await db
    .insert(customers)
    .values({ whatsappNumber: "+17135550133", name: "Devon Brooks", location: "Sugar Land" })
    .onConflictDoNothing()
    .returning();

  if (cust3) {
    const [conv3] = await db.insert(conversations).values({ customerId: cust3.id, status: "handoff" }).returning();
    await db.insert(messages).values([
      { conversationId: conv3.id, direction: "inbound", sender: "customer", content: "Steam is coming from under my hood and the temp gauge is red. Can I drive it 5 miles to your shop?" },
      {
        conversationId: conv3.id,
        direction: "outbound",
        sender: "system",
        content: "That's a safety question I don't want to guess on. I'm not a technician. I've passed your message, your vehicle details, and our whole conversation to our service team, and they'll reply here shortly. If the car feels unsafe to drive, please don't drive it and consider a tow.",
      },
    ]);
    const [lead3] = await db.insert(leads).values({
      customerId: cust3.id,
      conversationId: conv3.id,
      intent: "inquiry",
      productCategory: "maintenance",
      location: "Sugar Land",
      stage: "contacted",
      score: 30,
      lastCustomerMessageAt: new Date(Date.now() - 45 * 60_000),
    }).returning();
    await db.insert(handoffs).values({
      leadId: lead3.id,
      conversationId: conv3.id,
      reason: "Safety-critical vehicle hazard (smoke, leak, or overheating) - requires technician review.",
      status: "open",
    });
    await db.insert(leadActivities).values({
      leadId: lead3.id,
      type: "human_handoff",
      description: "Escalated to human: Safety-critical vehicle hazard (overheating/steam).",
    });
  }

  console.log("Demo Auto Care seed complete.");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
