import { NextRequest, NextResponse } from "next/server";
import { runFollowUpTick } from "@/lib/automation/follow-up-tick";

/**
 * Demo-mode "advance the clock" endpoint: lets the admin dashboard
 * trigger follow-up scheduling/sending without waiting real minutes.
 * Body: { simulateMinutesAhead?: number }
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const minutesAhead = typeof body?.simulateMinutesAhead === "number" ? body.simulateMinutesAhead : 0;
  const asOf = new Date(Date.now() + minutesAhead * 60_000);
  const result = await runFollowUpTick(asOf);
  return NextResponse.json(result);
}
