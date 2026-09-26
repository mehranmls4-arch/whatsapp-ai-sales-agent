import { NextRequest, NextResponse } from "next/server";
import { SimulatorSendSchema } from "@/lib/validation/schemas";
import { handleIncomingMessage } from "@/lib/agent/orchestrator";

/**
 * Powers the in-dashboard WhatsApp simulator. This bypasses the real
 * WhatsApp Cloud API entirely — it calls the exact same orchestrator
 * the webhook route calls, so the simulator exercises the real agent,
 * real tools, and real database, just without needing a WhatsApp
 * Business account.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = SimulatorSendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", issues: parsed.error.issues }, { status: 400 });
  }

  const result = await handleIncomingMessage({
    customerWhatsappNumber: parsed.data.customerWhatsappNumber,
    customerName: parsed.data.customerName,
    text: parsed.data.message,
  });

  return NextResponse.json(result);
}
