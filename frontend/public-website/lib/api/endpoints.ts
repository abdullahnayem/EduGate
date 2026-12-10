import "server-only";
import { apiGet, apiGetOrNull } from "./server";
import { ApiError } from "./shared";
import type {
  BlogCategory,
  BlogDetail,
  BlogListItem,
  CmsPage,
  DestinationDetail,
  DestinationSummary,
  Faq,
  Paged,
  PublicSettings,
  PublicStatistic,
  PublicTestimonial,
  ResolvedRedirect,
  ServiceItem,
  SitemapEntry,
  UniversityDetail,
  UniversityFilterOptions,
  UniversityListItem,
} from "./types";

const EMPTY_META = { page: 1, pageSize: 0, totalCount: 0, totalPages: 0 };

export async function getSettings(): Promise<PublicSettings> {
  return (await apiGet<PublicSettings>("/site-settings/public", { tags: ["settings"] })).data;
}

export async function getDestinations(): Promise<DestinationSummary[]> {
  return (await apiGet<DestinationSummary[]>("/destinations", { tags: ["destinations"] })).data;
}

export async function getDestination(slug: string): Promise<DestinationDetail | null> {
  return (await apiGetOrNull<DestinationDetail>(`/destinations/${encodeURIComponent(slug)}`, { tags: ["destinations"] }))?.data ?? null;
}

export async function getServices(): Promise<ServiceItem[]> {
  return (await apiGet<ServiceItem[]>("/services", { tags: ["services"] })).data;
}

export async function getService(slug: string): Promise<ServiceItem | null> {
  return (await apiGetOrNull<ServiceItem>(`/services/${encodeURIComponent(slug)}`, { tags: ["services"] }))?.data ?? null;
}

export interface UniversityQueryParams {
  country?: string;
  type?: string;
  level?: string;
  subject?: string;
  search?: string;
  featured?: boolean;
  page?: number;
  pageSize?: number;
}

export async function getUniversities(q: UniversityQueryParams): Promise<Paged<UniversityListItem>> {
  const res = await apiGet<UniversityListItem[]>("/universities", {
    params: { ...q },
    tags: ["universities"],
  });
  return { items: res.data, meta: res.meta ?? EMPTY_META };
}

export async function getFeaturedUniversities(take = 8, country?: string): Promise<UniversityListItem[]> {
  return (await apiGet<UniversityListItem[]>("/universities/featured", { params: { take, country }, tags: ["universities"] })).data;
}

export async function getUniversityFilters(): Promise<UniversityFilterOptions> {
  return (await apiGet<UniversityFilterOptions>("/universities/filters", { tags: ["universities"] })).data;
}

export async function getUniversity(slug: string): Promise<UniversityDetail | null> {
  return (await apiGetOrNull<UniversityDetail>(`/universities/slug/${encodeURIComponent(slug)}`, { tags: ["universities"] }))?.data ?? null;
}

export interface BlogQueryParams {
  category?: string;
  country?: string;
  page?: number;
  pageSize?: number;
}

export async function getBlogs(q: BlogQueryParams): Promise<Paged<BlogListItem>> {
  const res = await apiGet<BlogListItem[]>("/blogs", { params: { ...q }, tags: ["blogs"] });
  return { items: res.data, meta: res.meta ?? EMPTY_META };
}

export async function getBlog(slug: string): Promise<BlogDetail | null> {
  return (await apiGetOrNull<BlogDetail>(`/blogs/${encodeURIComponent(slug)}`, { tags: ["blogs"] }))?.data ?? null;
}

/**
 * Blog categories. If the dedicated endpoint is unavailable, derive the list from published posts
 * so the filter keeps working.
 */
export async function getBlogCategories(): Promise<BlogCategory[]> {
  try {
    return (await apiGet<BlogCategory[]>("/blog-categories", { tags: ["blogs"] })).data;
  } catch (e) {
    if (!(e instanceof ApiError)) throw e;
    const all = await getBlogs({ pageSize: 100 });
    const map = new Map<string, BlogCategory>();
    for (const b of all.items) {
      if (!b.categorySlug || !b.categoryName) continue;
      const existing = map.get(b.categorySlug);
      if (existing) existing.postCount += 1;
      else map.set(b.categorySlug, { id: map.size + 1, name: b.categoryName, slug: b.categorySlug, description: null, postCount: 1 });
    }
    return [...map.values()];
  }
}

export async function getTestimonials(take = 6): Promise<PublicTestimonial[]> {
  return (await apiGet<PublicTestimonial[]>("/testimonials", { params: { take }, tags: ["testimonials"] })).data;
}

export async function getStatistics(): Promise<PublicStatistic[]> {
  return (await apiGet<PublicStatistic[]>("/statistics", { tags: ["statistics"] })).data;
}

export async function getFaqs(params?: { category?: string; destination?: string }): Promise<Faq[]> {
  return (await apiGet<Faq[]>("/faqs", { params, tags: ["faqs"] })).data;
}

export async function getPage(slug: string): Promise<CmsPage | null> {
  return (await apiGetOrNull<CmsPage>(`/pages/${encodeURIComponent(slug)}`, { tags: ["pages"] }))?.data ?? null;
}

export async function getSitemap(): Promise<SitemapEntry[]> {
  return (await apiGet<SitemapEntry[]>("/seo/sitemap", { revalidate: 300, tags: ["sitemap"] })).data;
}

export async function resolveRedirect(path: string): Promise<ResolvedRedirect | null> {
  const res = await apiGet<{ redirect: ResolvedRedirect | null }>("/redirects/resolve", { params: { path }, revalidate: 60 });
  return res.data.redirect;
}

export async function getUniversityById(id: number): Promise<UniversityDetail | null> {
  return (await apiGetOrNull<UniversityDetail>(`/universities/${id}`, { tags: ["universities"] }))?.data ?? null;
}
