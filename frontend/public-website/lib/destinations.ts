import type { DestinationSummary } from "@/lib/api/types";
import { DESTINATIONS, type DestinationLink } from "@/lib/constants";

export interface DestinationCardData extends DestinationLink {
  tagline: string | null;
  summary: string | null;
  themeColor: string | null;
  universityCount: number;
}

/** Always exactly UK, Australia, Japan (in that order), enriched from the API when available. */
export function destinationCards(api: DestinationSummary[]): DestinationCardData[] {
  return DESTINATIONS.map((d) => {
    const match = api.find((a) => a.slug === d.slug || a.country === d.country);
    return {
      ...d,
      label: match?.name ?? d.label,
      tagline: match?.tagline ?? null,
      summary: match?.summary ?? null,
      themeColor: match?.themeColor ?? null,
      universityCount: match?.universityCount ?? 0,
    };
  });
}
