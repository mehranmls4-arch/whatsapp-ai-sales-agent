import { cn } from "@/lib/utils/cn";
import { forwardRef } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const VARIANT_STYLES: Record<Variant, string> = {
  primary: "bg-walnut text-white hover:bg-walnut/90",
  secondary: "bg-surface border border-border text-ink hover:bg-paper",
  ghost: "text-ink-soft hover:bg-paper",
  danger: "bg-clay text-white hover:bg-clay/90",
};

export const Button = forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }>(
  ({ className, variant = "primary", ...props }, ref) => (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass",
        VARIANT_STYLES[variant],
        className
      )}
      {...props}
    />
  )
);
Button.displayName = "Button";
