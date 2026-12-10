import Link from "next/link";
import { MediaImage } from "@/components/ui/MediaImage";
import type { MediaRef } from "@/lib/api/types";
import { cn } from "@/lib/utils";

export function Logo({ logo, name, className, onDark = false }: { logo: MediaRef | null; name: string; className?: string; onDark?: boolean }) {
  return (
    <Link href="/" aria-label={`${name} — home`} className={cn("inline-flex items-center", onDark && "rounded-lg bg-white px-3 py-2", className)}>
      {logo ? (
        <MediaImage media={logo} alt={name} priority sizes="180px" className="h-9 w-auto" />
      ) : (
        <span className="font-display text-xl font-semibold tracking-tight text-navy-950">
          Edu<span className="text-gold-600">Gate</span> International
        </span>
      )}
    </Link>
  );
}
