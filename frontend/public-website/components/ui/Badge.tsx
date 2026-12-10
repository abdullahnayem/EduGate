import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Badge({ children, tone = "navy", className }: { children: ReactNode; tone?: "navy" | "gold" | "light"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
        tone === "navy" && "bg-navy-50 text-navy-800",
        tone === "gold" && "bg-gold-100 text-gold-800",
        tone === "light" && "bg-white/10 text-white ring-1 ring-white/25",
        className,
      )}
    >
      {children}
    </span>
  );
}
