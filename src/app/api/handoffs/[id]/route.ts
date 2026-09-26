import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { conversations, handoffs } from "@/db/schema";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const handoffId = Number(id);
  if (!Number.isInteger(handoffId)) return NextResponse.json({ error: "Invalid handoff id" }, { status: 400 });

  const body = await req.json().catch(() => null);
  if (!body || body.status !== "resolved") {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const [handoff] = await db.select().from(handoffs).where(eq(handoffs.id, handoffId)).limit(1);
  if (!handoff) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await db.update(handoffs).set({ status: "resolved", resolvedAt: new Date() }).where(eq(handoffs.id, handoffId));
  await db.update(conversations).set({ status: "active", updatedAt: new Date() }).where(eq(conversations.id, handoff.conversationId));

  return NextResponse.json({ ok: true });
}
