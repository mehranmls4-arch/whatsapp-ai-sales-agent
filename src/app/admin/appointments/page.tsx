import { db } from "@/db/client";
import { appointments, customers, leads } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { StagePill } from "@/components/ui/badge";
import { AppointmentActions } from "@/components/appointment-actions";
import { formatRelativeTime } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export default async function AppointmentsPage() {
  const rows = await db
    .select({
      id: appointments.id, status: appointments.status, preferredTimeText: appointments.preferredTimeText,
      notes: appointments.notes, createdAt: appointments.createdAt,
      customerName: customers.name, customerWhatsapp: customers.whatsappNumber, leadId: leads.id,
    })
    .from(appointments)
    .innerJoin(leads, eq(appointments.leadId, leads.id))
    .innerJoin(customers, eq(appointments.customerId, customers.id))
    .orderBy(desc(appointments.createdAt));

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-semibold">Appointments</h1>
        <p className="mt-1 text-sm text-ink-soft">Drop-off bookings, call-backs, and appointment requests captured by the agent.</p>
      </div>
      <div className="space-y-2">
        {rows.length === 0 && <p className="text-sm text-ink-soft">No appointments requested yet.</p>}
        {rows.map((a) => (
          <div key={a.id} className="flex items-center justify-between rounded-lg border border-border bg-surface px-4 py-3 gap-4">
            <div className="min-w-0">
              <div className="font-medium">{a.customerName ?? a.customerWhatsapp}</div>
              <div className="text-sm text-ink-soft">{a.preferredTimeText ?? "No preferred time given"}{a.notes ? ` · ${a.notes}` : ""}</div>
              <div className="text-xs text-ink-soft mt-0.5">Requested {formatRelativeTime(a.createdAt)}</div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <StagePill value={a.status} />
              <AppointmentActions id={a.id} status={a.status} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
