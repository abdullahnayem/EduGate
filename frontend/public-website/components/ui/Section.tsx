import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionProps {
  id?: string;
  className?: string;
  tone?: "white" | "mist" | "navy";
  children: ReactNode;
  labelledBy?: string;
}

export function Section({ id, className, tone = "white", children, labelledBy }: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn(
        "py-16 sm:py-20 lg:py-24",
        tone === "mist" && "bg-mist",
        tone === "navy" && "on-dark relative overflow-hidden bg-navy-950 text-white",
        className,
      )}
    >
      <div className="container-page">{children}</div>
    </section>
  );
}

interface SectionHeadingProps {
  id?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  tone?: "light" | "dark";
  as?: "h1" | "h2";
  className?: string;
}

export function SectionHeading({ id, eyebrow, title, description, align = "left", tone = "light", as: Tag = "h2", className }: SectionHeadingProps) {
  return (
    <div className={cn("max-w-3xl", align === "center" && "mx-auto text-center", className)}>
      {eyebrow && <p className={cn("eyebrow", align === "center" && "justify-center", tone === "dark" && "eyebrow-light")}>{eyebrow}</p>}
      <Tag id={id} className={cn("mt-3 text-3xl leading-tight sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]", tone === "dark" && "text-white")}>
        {title}
      </Tag>
      {description && <p className={cn("mt-4 text-lg leading-8", tone === "dark" ? "text-navy-100" : "text-slate-600")}>{description}</p>}
    </div>
  );
}
