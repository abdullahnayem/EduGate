import type { MetadataRoute } from "next";
import { getSitemap } from "@/lib/api/endpoints";
import { BUILD_OFFLINE, SITE_URL } from "@/lib/env";

export const revalidate = 300;

const STATIC: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/about", priority: 0.6, changeFrequency: "yearly" },
  { path: "/services", priority: 0.7, changeFrequency: "monthly" },
  { path: "/universities", priority: 0.8, changeFrequency: "weekly" },
  { path: "/blogs", priority: 0.7, changeFrequency: "weekly" },
  { path: "/contact", priority: 0.6, changeFrequency: "yearly" },
  { path: "/book-consultation", priority: 0.8, changeFrequency: "yearly" },
];

const FREQ = new Set(["always", "hourly", "daily", "weekly", "monthly", "yearly", "never"]);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = STATIC.map((s) => ({
    url: `${SITE_URL}${s.path === "/" ? "" : s.path}`,
    changeFrequency: s.changeFrequency,
    priority: s.priority,
  }));
  if (BUILD_OFFLINE) return entries;

  const seen = new Set(entries.map((e) => e.url));
  for (const e of await getSitemap()) {
    // The API emits /blog/{slug}; the site serves /blogs/{slug}.
    const path = e.path.startsWith("/blog/") ? `/blogs/${e.path.slice(6)}` : e.path;
    const url = `${SITE_URL}${path}`;
    if (seen.has(url)) continue;
    seen.add(url);
    entries.push({
      url,
      lastModified: new Date(e.lastModified.endsWith("Z") ? e.lastModified : `${e.lastModified}Z`),
      changeFrequency: FREQ.has(e.changeFrequency) ? (e.changeFrequency as MetadataRoute.Sitemap[number]["changeFrequency"]) : undefined,
      priority: e.priority,
    });
  }
  return entries;
}
