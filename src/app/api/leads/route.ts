import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { customers, leads } from "@/db/schema";

export async function GET(req: NextRequest) {
  const stage = req.nextUrl.searchParams.get("stage");

  const rows = await db
    .select({
      id: leads.id,
      stage: leads.stage,
      score: leads.score,
      productCategory: leads.productCategory,
      budgetMax: leads.budgetMax,
      location: leads.location,
      purchaseTimeline: leads.purchaseTimeline,
      appointmentInterest: leads.appointmentInterest,
      aiSummary: leads.aiSummary,
      updatedAt: leads.updatedAt,
      createdAt: leads.createdAt,
      customerId: customers.id,
      customerName: customers.name,
      customerWhatsapp: customers.whatsappNumber,
    })
    .from(leads)
    .innerJoin(customers, eq(leads.customerId, customers.id))
    .orderBy(desc(leads.updatedAt));

  const filtered = stage ? rows.filter((r) => r.stage === stage) : rows;
  return NextResponse.json({ leads: filtered });
}
