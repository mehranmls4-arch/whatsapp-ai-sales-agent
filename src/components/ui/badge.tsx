import { cn } from "@/lib/utils/cn";

const STAGE_STYLES: Record<string, string> = {
  new: "bg-slate-soft text-slate",
  contacted: "bg-brass-soft text-walnut",
  qualified: "bg-sage-soft text-sage",
  proposal: "bg-brass-soft text-walnut",
  appointment: "bg-sage-soft text-sage",
  won: "bg-sage text-white",
  lost: "bg-clay-soft text-clay",
  pending: "bg-brass-soft text-walnut",
  confirmed: "bg-sage-soft text-sage",
  completed: "bg-sage text-white",
  cancelled: "bg-clay-soft text-clay",
  open: "bg-clay-soft text-clay",
  resolved: "bg-sage-soft text-sage",
  active: "bg-sage-soft text-sage",
  handoff: "bg-clay-soft text-clay",
  closed: "bg-slate-soft text-slate",
  in_stock: "bg-sage-soft text-sage",
  low_stock: "bg-brass-soft text-walnut",
  out_of_stock: "bg-clay-soft text-clay",
};

export function StagePill({ value }: { value: string }) {
  const style = STAGE_STYLES[value] ?? "bg-slate-soft text-slate";
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", style)}>
      {value.replace(/_/g, " ")}
    </span>
  );
}

export function Badge({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-ink-soft", className)}>
      {children}
    </span>
  );
}
