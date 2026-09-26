import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { appointments } from "@/db/schema";

const ALLOWED = ["pending", "confirmed", "completed", "cancelled"];

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const apptId = Number(id);
  if (!Number.isInteger(apptId)) return NextResponse.json({ error: "Invalid appointment id" }, { status: 400 });

  const body = await req.json().catch(() => null);
  if (!body || !ALLOWED.includes(body.status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  await db.update(appointments).set({ status: body.status }).where(eq(appointments.id, apptId));
  return NextResponse.json({ ok: true });
}
