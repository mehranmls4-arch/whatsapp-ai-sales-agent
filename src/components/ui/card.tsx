import { cn } from "@/lib/utils/cn";

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("rounded-lg border border-border bg-surface", className)}>{children}</div>;
}

export function CardHeader({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("border-b border-border px-5 py-4", className)}>{children}</div>;
}

export function CardBody({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("px-5 py-4", className)}>{children}</div>;
}

export function StatCard({
  label, value, accent = "brass", sub,
}: { label: string; value: string | number; accent?: "brass" | "sage" | "clay" | "slate"; sub?: string }) {
  const accentColor = { brass: "border-l-brass", sage: "border-l-sage", clay: "border-l-clay", slate: "border-l-slate" }[accent];
  return (
    <div className={cn("rounded-lg border border-border border-l-4 bg-surface px-5 py-4", accentColor)}>
      <div className="text-sm text-ink-soft">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
      {sub && <div className="mt-1 text-xs text-ink-soft">{sub}</div>}
    </div>
  );
}
