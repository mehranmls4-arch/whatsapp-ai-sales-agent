import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { automationRules } from "@/db/schema";

export async function GET() {
  const rows = await db.select().from(automationRules).orderBy(automationRules.id);
  return NextResponse.json({ rules: rows });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body.id !== "number" || typeof body.enabled !== "boolean") {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  await db.update(automationRules).set({ enabled: body.enabled }).where(eq(automationRules.id, body.id));
  return NextResponse.json({ ok: true });
}
