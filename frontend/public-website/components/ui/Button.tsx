import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "gold" | "outline" | "ghost" | "outline-light";
type Size = "sm" | "md" | "lg";

export function buttonStyles({ variant = "primary", size = "md", className }: { variant?: Variant; size?: Size; className?: string } = {}): string {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition duration-200 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-60",
    size === "sm" && "px-4 py-2 text-sm",
    size === "md" && "px-6 py-3 text-[0.95rem]",
    size === "lg" && "px-8 py-4 text-base",
    variant === "primary" && "bg-navy-900 text-white shadow-soft hover:bg-navy-700",
    variant === "gold" && "bg-gold-500 text-navy-950 shadow-soft hover:bg-gold-400",
    variant === "outline" && "border border-navy-900/20 bg-white text-navy-900 hover:border-navy-900 hover:bg-navy-50",
    variant === "outline-light" && "border border-white/30 bg-white/5 text-white hover:border-white hover:bg-white/15",
    variant === "ghost" && "text-navy-900 hover:bg-navy-50",
    className,
  );
}

interface ButtonLinkProps extends Omit<ComponentProps<typeof Link>, "className"> {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
}

export function ButtonLink({ variant, size, className, children, ...props }: ButtonLinkProps) {
  return (
    <Link className={buttonStyles({ variant, size, className })} {...props}>
      {children}
    </Link>
  );
}
