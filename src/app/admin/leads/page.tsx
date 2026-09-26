import { db } from "@/db/client";
import { customers, leads } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { StagePill } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";
import { formatPKR, formatRelativeTime, titleCase } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

const STAGES = ["all", "new", "contacted", "qualified", "proposal", "appointment", "won", "lost"] as const;

async function getLeads() {
  return db
    .select({
      id: leads.id, stage: leads.stage, score: leads.score, intent: leads.intent, productCategory: leads.productCategory,
      budgetMax: leads.budgetMax, location: leads.location, purchaseTimeline: leads.purchaseTimeline, updatedAt: leads.updatedAt,
      customerName: customers.name, customerWhatsapp: customers.whatsappNumber,
    })
    .from(leads)
    .innerJoin(customers, eq(leads.customerId, customers.id))
    .orderBy(desc(leads.updatedAt));
}

export default async function LeadsPage({ searchParams }: { searchParams: Promise<{ stage?: string; q?: string; minScore?: string }> }) {
  const { stage, q, minScore } = await searchParams;
  let rows = await getLeads();

  if (stage && stage !== "all") rows = rows.filter((r) => r.stage === stage);
  if (q) {
    const needle = q.toLowerCase();
    rows = rows.filter((r) => (r.customerName ?? "").toLowerCase().includes(needle) || r.customerWhatsapp.includes(needle) || (r.productCategory ?? "").toLowerCase().includes(needle));
  }
  if (minScore) {
    const min = Number(minScore);
    if (!Number.isNaN(min)) rows = rows.filter((r) => r.score >= min);
  }

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-6xl">
      <div>
        <h1 className="font-display text-2xl font-semibold">Leads</h1>
        <p className="mt-1 text-sm text-ink-soft">Every customer conversation the AI agent has captured as a lead.</p>
      </div>

      <form className="flex flex-wrap items-center gap-3" method="get">
        {stage && <input type="hidden" name="stage" value={stage} />}
        <input
          type="text" name="q" defaultValue={q ?? ""} placeholder="Search name, phone, or category…"
          className="rounded-md border border-border px-3 py-1.5 text-sm w-64"
        />
        <input
          type="number" name="minScore" defaultValue={minScore ?? ""} placeholder="Min score" min={0} max={100}
          className="rounded-md border border-border px-3 py-1.5 text-sm w-28"
        />
        <button type="submit" className="rounded-md bg-walnut text-white px-3.5 py-1.5 text-sm font-medium hover:bg-walnut/90">Filter</button>
        {(q || minScore) && <Link href={stage ? `/admin/leads?stage=${stage}` : "/admin/leads"} className="text-sm text-ink-soft hover:underline">Clear</Link>}
      </form>

      <div className="flex flex-wrap gap-1.5 border-b border-border pb-3">
        {STAGES.map((s) => (
          <Link
            key={s}
            href={s === "all" ? "/admin/leads" : `/admin/leads?stage=${s}`}
            className={cn(
              "rounded-full px-3 py-1.5 text-sm capitalize transition-colors",
              (stage ?? "all") === s ? "bg-walnut text-white" : "text-ink-soft hover:bg-paper"
            )}
          >
            {s}
          </Link>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-surface overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-paper text-ink-soft text-xs uppercase tracking-wide">
            <tr>
              <th className="text-left px-4 py-2.5 font-medium">Customer</th>
              <th className="text-left px-4 py-2.5 font-medium">Intent</th>
              <th className="text-left px-4 py-2.5 font-medium">Category</th>
              <th className="text-left px-4 py-2.5 font-medium">Budget</th>
              <th className="text-left px-4 py-2.5 font-medium">Timeline</th>
              <th className="text-left px-4 py-2.5 font-medium">Stage</th>
              <th className="text-left px-4 py-2.5 font-medium">Score</th>
              <th className="text-left px-4 py-2.5 font-medium">Last activity</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-ink-soft">No leads match this filter.</td></tr>
            )}
            {rows.map((lead) => (
              <tr key={lead.id} className="border-t border-border hover:bg-paper/60">
                <td className="px-4 py-2.5">
                  <Link href={`/admin/leads/${lead.id}`} className="font-medium hover:underline">{lead.customerName ?? lead.customerWhatsapp}</Link>
                  <div className="text-xs text-ink-soft">{lead.customerWhatsapp}</div>
                </td>
                <td className="px-4 py-2.5 text-ink-soft">{titleCase(lead.intent)}</td>
                <td className="px-4 py-2.5 text-ink-soft">{titleCase(lead.productCategory)}</td>
                <td className="px-4 py-2.5 tabular-nums">{formatPKR(lead.budgetMax)}</td>
                <td className="px-4 py-2.5 text-ink-soft">{titleCase(lead.purchaseTimeline)}</td>
                <td className="px-4 py-2.5"><StagePill value={lead.stage} /></td>
                <td className="px-4 py-2.5 tabular-nums">{lead.score}</td>
                <td className="px-4 py-2.5 text-ink-soft">{formatRelativeTime(lead.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
