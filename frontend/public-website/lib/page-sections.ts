import type { CmsPage, PageSection } from "@/lib/api/types";

export function visibleSections(page: CmsPage | null | undefined): PageSection[] {
  return (page?.sections ?? []).filter((s) => s.isVisible).sort((a, b) => a.sortOrder - b.sortOrder);
}

export function sectionByKey(page: CmsPage | null | undefined, key: string): PageSection | undefined {
  return visibleSections(page).find((s) => s.key === key);
}

export function sectionsWithPrefix(page: CmsPage | null | undefined, prefix: string): PageSection[] {
  return visibleSections(page).filter((s) => s.key.startsWith(prefix));
}
