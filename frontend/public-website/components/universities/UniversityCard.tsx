import Link from "next/link";
import { MapPin } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { MediaImage } from "@/components/ui/MediaImage";
import type { UniversityListItem } from "@/lib/api/types";
import { countryLabel, institutionTypeLabel } from "@/lib/constants";

export function UniversityCard({ u }: { u: UniversityListItem }) {
  const place = [u.city, countryLabel(u.country)].filter(Boolean).join(", ");
  return (
    <Link
      href={`/universities/${u.slug}`}
      className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-soft transition hover:-translate-y-0.5 hover:border-navy-300 hover:shadow-lift"
    >
      <div className="flex h-16 items-center">
        {u.logo ? (
          <MediaImage media={u.logo} alt={`${u.name} logo`} sizes="200px" className="max-h-14 w-auto max-w-[70%] object-contain object-left" />
        ) : (
          <span aria-hidden className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900 font-display text-xl text-gold-400">
            {u.name.charAt(0)}
          </span>
        )}
      </div>
      <h3 className="mt-4 text-xl leading-snug text-navy-950 group-hover:text-navy-700">{u.name}</h3>
      <p className="mt-2 inline-flex items-start gap-1.5 text-sm text-slate-600">
        <MapPin aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" />
        {place}
      </p>
      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <Badge>{institutionTypeLabel(u.type)}</Badge>
        {u.courseCount > 0 && <Badge tone="gold">{u.courseCount} courses</Badge>}
      </div>
    </Link>
  );
}
