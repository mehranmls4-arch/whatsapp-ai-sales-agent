"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils/cn";
import {
  LayoutDashboard, Users, MessageSquare, MessagesSquare, Package, CalendarClock, Workflow, BarChart3, Home,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/leads", label: "Leads", icon: Users },
  { href: "/admin/conversations", label: "Conversations", icon: MessageSquare },
  { href: "/admin/simulator", label: "WhatsApp Simulator", icon: MessagesSquare },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/appointments", label: "Appointments", icon: CalendarClock },
  { href: "/admin/automation", label: "Automation", icon: Workflow },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
];

export function AdminSidebar() {
  const pathname = usePathname();
  return (
    <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-border bg-surface">
      <div className="px-5 py-5 border-b border-border">
        <Link href="/" className="flex items-center gap-2">
          <span className="font-display text-lg font-semibold text-walnut">
            {(process.env.NEXT_PUBLIC_BUSINESS_DOMAIN ?? "auto_repair").toLowerCase() === "furniture"
              ? "NovaHome"
              : "Demo Auto Care"}
          </span>
        </Link>
        <p className="mt-0.5 text-xs text-ink-soft">
          {(process.env.NEXT_PUBLIC_BUSINESS_DOMAIN ?? "auto_repair").toLowerCase() === "furniture"
            ? "Sales Ops Console"
            : "Service Ops Console"}
        </p>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                active ? "bg-brass-soft text-walnut font-medium" : "text-ink-soft hover:bg-paper hover:text-ink"
              )}
            >
              <Icon size={16} strokeWidth={1.75} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="px-5 py-4 border-t border-border">
        <Link href="/" className="flex items-center gap-2 text-xs text-ink-soft hover:text-ink">
          <Home size={14} /> Back to site
        </Link>
      </div>
    </aside>
  );
}
