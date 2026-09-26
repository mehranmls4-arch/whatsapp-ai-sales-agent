import { db } from "@/db/client";
import { agentRuns, appointments, conversations, customers, handoffs, leads } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { StatCard } from "@/components/ui/card";
import { StagePill } from "@/components/ui/badge";
import { formatRelativeTime, titleCase } from "@/lib/utils/format";
import Link from "next/link";

export const dynamic = "force-dynamic";

async function getOverviewData() {
  const allLeads = await db.select().from(leads);
  const total = allLeads.length;
  const byStage: Record<string, number> = {};
  for (const l of allLeads) byStage[l.stage] = (byStage[l.stage] ?? 0) + 1;

  const qualifiedOrBetter = allLeads.filter((l) =>
    ["qualified", "proposal", "appointment", "won"].includes(l.stage)
  ).length;
  const qualificationRate = total > 0 ? Math.round((qualifiedOrBetter / total) * 100) : 0;

  const pendingAppointments = await db.select().from(appointments).where(eq(appointments.status, "pending"));
  const openHandoffs = await db.select().from(handoffs).where(eq(handoffs.status, "open"));

  const [{ count: aiRunCount }] = await db.select({ count: sql<number>`count(*)::int` }).from(agentRuns);
  const [{ count: convCount }] = await db.select({ count: sql<number>`count(*)::int` }).from(conversations);

  const recent = await db
    .select({
      id: leads.id, stage: leads.stage, score: leads.score, productCategory: leads.productCategory,
      customerName: customers.name, customerWhatsapp: customers.whatsappNumber, updatedAt: leads.updatedAt,
    })
    .from(leads)
    .innerJoin(customers, eq(leads.customerId, customers.id))
    .orderBy(desc(leads.updatedAt))
    .limit(6);

  return { total, byStage, qualificationRate, pendingAppointments: pendingAppointments.length, openHandoffs: openHandoffs.length, aiRunCount, convCount, recent };
}

export default async function OverviewPage() {
  const data = await getOverviewData();

  return (
    <div className="p-6 md:p-8 space-y-8 max-w-6xl">
      <div>
        <h1 className="font-display text-2xl font-semibold">Overview</h1>
        <p className="mt-1 text-sm text-ink-soft">Live snapshot of NovaHome&apos;s WhatsApp sales pipeline. Demo data seeded alongside live simulator activity.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total leads" value={data.total} accent="slate" />
        <StatCard label="Qualification rate" value={`${data.qualificationRate}%`} accent="sage" sub="qualified stage or further" />
        <StatCard label="Pending appointments" value={data.pendingAppointments} accent="brass" />
        <StatCard label="Open handoffs" value={data.openHandoffs} accent="clay" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="AI-handled turns" value={data.aiRunCount} accent="sage" sub="agent_runs logged" />
        <StatCard label="Conversations" value={data.convCount} accent="slate" />
        <StatCard label="New" value={data.byStage.new ?? 0} accent="slate" />
        <StatCard label="Won" value={data.byStage.won ?? 0} accent="sage" />
      </div>

      <div>
        <h2 className="font-display text-lg font-semibold mb-3">Pipeline by stage</h2>
        <div className="flex flex-wrap gap-3">
          {["new", "contacted", "qualified", "proposal", "appointment", "won", "lost"].map((stage) => (
            <div key={stage} className="rounded-lg border border-border bg-surface px-4 py-3 min-w-[110px]">
              <StagePill value={stage} />
              <div className="mt-2 text-xl font-semibold tabular-nums">{data.byStage[stage] ?? 0}</div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg font-semibold">Recently updated leads</h2>
          <Link href="/admin/leads" className="text-sm text-walnut hover:underline">View all →</Link>
        </div>
        <div className="rounded-lg border border-border bg-surface overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-paper text-ink-soft text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-4 py-2.5 font-medium">Customer</th>
                <th className="text-left px-4 py-2.5 font-medium">Category</th>
                <th className="text-left px-4 py-2.5 font-medium">Stage</th>
                <th className="text-left px-4 py-2.5 font-medium">Score</th>
                <th className="text-left px-4 py-2.5 font-medium">Updated</th>
              </tr>
            </thead>
            <tbody>
              {data.recent.map((lead) => (
                <tr key={lead.id} className="border-t border-border hover:bg-paper/60">
                  <td className="px-4 py-2.5">
                    <Link href={`/admin/leads/${lead.id}`} className="font-medium hover:underline">
                      {lead.customerName ?? lead.customerWhatsapp}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5 text-ink-soft">{titleCase(lead.productCategory)}</td>
                  <td className="px-4 py-2.5"><StagePill value={lead.stage} /></td>
                  <td className="px-4 py-2.5 tabular-nums">{lead.score}</td>
                  <td className="px-4 py-2.5 text-ink-soft">{formatRelativeTime(lead.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
