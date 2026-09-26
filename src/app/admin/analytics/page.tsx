import { db } from "@/db/client";
import { conversations, followUps, handoffs, leads } from "@/db/schema";
import { StatCard, Card, CardHeader, CardBody } from "@/components/ui/card";
import { ConversationsOverTimeChart, ProductCategoryPie, StageFunnelChart } from "@/components/analytics-charts";
import { titleCase } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

async function getAnalytics() {
  const allLeads = await db.select().from(leads);
  const stageOrder = ["new", "contacted", "qualified", "proposal", "appointment", "won", "lost"];
  const stageCounts = stageOrder.map((stage) => ({ stage: titleCase(stage), count: allLeads.filter((l) => l.stage === stage).length }));

  const categoryMap = new Map<string, number>();
  for (const l of allLeads) {
    const cat = l.productCategory ? titleCase(l.productCategory) : "Unspecified";
    categoryMap.set(cat, (categoryMap.get(cat) ?? 0) + 1);
  }
  const categoryData = [...categoryMap.entries()].map(([name, value]) => ({ name, value }));

  const allConvos = await db.select().from(conversations);
  const dayMap = new Map<string, number>();
  for (const c of allConvos) {
    const day = c.createdAt.toISOString().slice(0, 10);
    dayMap.set(day, (dayMap.get(day) ?? 0) + 1);
  }
  const conversationsOverTime = [...dayMap.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, count]) => ({ date, count }));

  const totalLeads = allLeads.length;
  const qualifiedOrBetter = allLeads.filter((l) => ["qualified", "proposal", "appointment", "won"].includes(l.stage)).length;
  const won = allLeads.filter((l) => l.stage === "won").length;
  const conversionRate = totalLeads > 0 ? Math.round((won / totalLeads) * 100) : 0;
  const qualificationRate = totalLeads > 0 ? Math.round((qualifiedOrBetter / totalLeads) * 100) : 0;

  const allHandoffs = await db.select().from(handoffs);
  const allFollowUps = await db.select().from(followUps);
  const sentFollowUps = allFollowUps.filter((f) => f.status === "sent").length;

  return {
    stageCounts, categoryData, conversationsOverTime, totalLeads, qualificationRate, conversionRate,
    aiHandledCount: allConvos.length, humanHandoffCount: allHandoffs.length,
    followUpsTotal: allFollowUps.length, followUpsSent: sentFollowUps,
  };
}

export default async function AnalyticsPage() {
  const data = await getAnalytics();

  return (
    <div className="p-6 md:p-8 space-y-8 max-w-5xl">
      <div>
        <h1 className="font-display text-2xl font-semibold">Analytics</h1>
        <p className="mt-1 text-sm text-ink-soft">Demo/seed data mixed with anything you send through the simulator — not real-world business metrics.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total leads" value={data.totalLeads} accent="slate" />
        <StatCard label="Qualification rate" value={`${data.qualificationRate}%`} accent="sage" />
        <StatCard label="Conversion rate (won)" value={`${data.conversionRate}%`} accent="brass" />
        <StatCard label="Human handoffs" value={data.humanHandoffCount} accent="clay" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="font-medium">Leads by pipeline stage</CardHeader>
          <CardBody><StageFunnelChart data={data.stageCounts} /></CardBody>
        </Card>
        <Card>
          <CardHeader className="font-medium">Interest by product category</CardHeader>
          <CardBody>
            {data.categoryData.length === 0 ? <p className="text-sm text-ink-soft py-16 text-center">No data yet.</p> : <ProductCategoryPie data={data.categoryData} />}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader className="font-medium">Conversations over time</CardHeader>
        <CardBody>
          {data.conversationsOverTime.length === 0 ? <p className="text-sm text-ink-soft py-16 text-center">No data yet.</p> : <ConversationsOverTimeChart data={data.conversationsOverTime} />}
        </CardBody>
      </Card>

      <div className="grid md:grid-cols-2 gap-4">
        <Card><CardBody>
          <div className="text-sm text-ink-soft">Follow-up performance</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums">{data.followUpsSent} / {data.followUpsTotal}</div>
          <div className="text-xs text-ink-soft mt-1">follow-ups sent out of scheduled</div>
        </CardBody></Card>
        <Card><CardBody>
          <div className="text-sm text-ink-soft">AI vs human handling</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums">{data.aiHandledCount} <span className="text-base text-ink-soft">conversations</span></div>
          <div className="text-xs text-ink-soft mt-1">{data.humanHandoffCount} escalated to a human</div>
        </CardBody></Card>
      </div>
    </div>
  );
}
