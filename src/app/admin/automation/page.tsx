import { db } from "@/db/client";
import { automationRules } from "@/db/schema";
import { AutomationClient } from "@/components/automation-client";

export const dynamic = "force-dynamic";

export default async function AutomationPage() {
  const rows = await db.select().from(automationRules).orderBy(automationRules.id);
  return (
    <div className="p-6 md:p-8 space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-semibold">Automation</h1>
        <p className="mt-1 text-sm text-ink-soft">Documented rules — no hidden logic. Each one maps a trigger straight to an action.</p>
      </div>
      <AutomationClient initialRules={rows as never} />
    </div>
  );
}
