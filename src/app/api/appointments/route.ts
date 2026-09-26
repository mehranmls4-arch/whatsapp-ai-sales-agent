import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { appointments, customers, leads } from "@/db/schema";

export async function GET() {
  const rows = await db
    .select({
      id: appointments.id,
      status: appointments.status,
      preferredTimeText: appointments.preferredTimeText,
      notes: appointments.notes,
      createdAt: appointments.createdAt,
      leadId: leads.id,
      leadStage: leads.stage,
      customerName: customers.name,
      customerWhatsapp: customers.whatsappNumber,
    })
    .from(appointments)
    .innerJoin(leads, eq(appointments.leadId, leads.id))
    .innerJoin(customers, eq(appointments.customerId, customers.id))
    .orderBy(desc(appointments.createdAt));

  return NextResponse.json({ appointments: rows });
}
