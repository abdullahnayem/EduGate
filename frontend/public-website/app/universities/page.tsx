import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Search } from "lucide-react";
import { UniversityCard } from "@/components/universities/UniversityCard";
import { Pagination } from "@/components/ui/Pagination";
import { PageHero } from "@/components/ui/PageHero";
import { ButtonLink } from "@/components/ui/Button";
import { getUniversities, getUniversityFilters } from "@/lib/api/endpoints";
import type { UniversityListItem } from "@/lib/api/types";
import { COUNTRIES, INSTITUTION_TYPES, countryLabel, normalizeCountry } from "@/lib/constants";
import { safe } from "@/lib/safe";
import { buildMetadata } from "@/lib/seo";
import { firstParam, positiveInt } from "@/lib/utils";

const PAGE_SIZE = 12;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const sp = await searchParams;
  const filtered = Boolean(firstParam(sp.country) || firstParam(sp.type) || firstParam(sp.city) || firstParam(sp.q) || firstParam(sp.page));
  const meta = buildMetadata({
    title: "Universities and colleges in the UK, Australia and Japan",
    description: "Browse the universities, colleges and Japanese language schools EduGate International works with for students from Bangladesh. Filter by country, type and city.",
    path: "/universities",
  });
  // Filtered/paginated views are not separate canonical pages.
  return filtered ? { ...meta, robots: { index: false, follow: true } } : meta;
}

export default async function UniversitiesPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const country = normalizeCountry(firstParam(sp.country));
  const typeParam = firstParam(sp.type);
  const type = INSTITUTION_TYPES.find((t) => t.value === typeParam)?.value;
  const city = firstParam(sp.city)?.trim() || undefined;
  const q = firstParam(sp.q)?.trim().slice(0, 100) || undefined;
  const page = positiveInt(firstParam(sp.page));

  const [filters, allForCities] = await Promise.all([
    safe(getUniversityFilters(), { countries: [], levels: [], subjects: [], types: [] }),
    safe(getUniversities({ pageSize: 100, country }), { items: [] as UniversityListItem[], meta: { page: 1, pageSize: 100, totalCount: 0, totalPages: 0 } }),
  ]);
  const cities = [...new Set(allForCities.items.map((u) => u.city).filter((c): c is string => Boolean(c)))].sort((a, b) => a.localeCompare(b));

  let items: UniversityListItem[];
  let totalCount: number;
  let totalPages: number;
  if (city && q) {
    // The API has no city filter: search by text, then narrow by city here.
    const res = await getUniversities({ country, type, search: q, pageSize: 100 });
    const matches = res.items.filter((u) => u.city === city);
    totalCount = matches.length;
    totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
    items = matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  } else {
    const res = await getUniversities({ country, type, search: city ?? q, page, pageSize: PAGE_SIZE });
    items = res.items;
    totalCount = res.meta.totalCount;
    totalPages = res.meta.totalPages;
  }

  if (totalPages > 0 && page > totalPages) {
    const sp2 = new URLSearchParams();
    for (const [k, v] of Object.entries({ country, type, city, q })) if (v) sp2.set(k, v);
    if (totalPages > 1) sp2.set("page", String(totalPages));
    redirect(`/universities${sp2.size ? `?${sp2}` : ""}`);
  }

  const typeOptions = INSTITUTION_TYPES.filter((t) => filters.types.length === 0 || filters.types.includes(t.value));
  const query = { country, type, city, q };
  const hasFilters = Boolean(country || type || city || q);
  const label = "mb-1.5 block text-sm font-semibold text-navy-950";

  return (
    <>
      <PageHero
        title="Universities and colleges"
        description="Institutions we work with for students from Bangladesh. Listings are for guidance; entry requirements, fees and intakes are set by each institution."
        crumbs={[{ name: "Home", href: "/" }, { name: "Universities", href: "/universities" }]}
      />
      <section className="container-page py-12 lg:py-16" aria-label="Institution directory">
        <form method="get" action="/universities" role="search" className="grid gap-4 rounded-2xl border border-slate-200 bg-mist p-5 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr_auto] lg:items-end">
          <div>
            <label htmlFor="f-q" className={label}>Search</label>
            <div className="relative">
              <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input id="f-q" name="q" type="search" defaultValue={q} maxLength={100} placeholder="Name, city or campus" className="field-input pl-10" />
            </div>
          </div>
          <div>
            <label htmlFor="f-country" className={label}>Country</label>
            <select id="f-country" name="country" defaultValue={country ?? ""} className="field-input">
              <option value="">All three countries</option>
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>{countryLabel(c)}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f-type" className={label}>Type</label>
            <select id="f-type" name="type" defaultValue={type ?? ""} className="field-input">
              <option value="">All types</option>
              {typeOptions.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f-city" className={label}>City</label>
            <select id="f-city" name="city" defaultValue={city ?? ""} className="field-input">
              <option value="">Any city</option>
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
            <button type="submit" className="inline-flex flex-1 items-center justify-center rounded-full bg-navy-900 px-6 py-3 text-[0.95rem] font-semibold text-white hover:bg-navy-700">Apply</button>
            {hasFilters && (
              <Link href="/universities" className="inline-flex items-center justify-center rounded-full px-4 py-3 text-sm font-semibold text-navy-800 underline underline-offset-4">Clear</Link>
            )}
          </div>
        </form>

        <p className="mt-8 text-slate-600" role="status" aria-live="polite">
          {totalCount === 0 ? "No institutions found." : `Showing ${totalCount} ${totalCount === 1 ? "institution" : "institutions"}${totalPages > 1 ? ` · page ${Math.min(page, totalPages)} of ${totalPages}` : ""}`}
        </p>

        {items.length > 0 ? (
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((u) => (
              <li key={u.id}>
                <UniversityCard u={u} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <h2 className="text-2xl">
              {country && !q && !type && !city ? `No ${countryLabel(country)} institutions are listed yet` : "Nothing matches those filters"}
            </h2>
            <p className="mx-auto mt-3 max-w-xl leading-7 text-slate-600">
              {country && !q && !type && !city
                ? "Our team can still advise on options for this destination. Get in touch and we will help you shortlist."
                : "Try removing a filter or searching with a different word."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {hasFilters && <ButtonLink href="/universities" variant="outline">Clear filters</ButtonLink>}
              <ButtonLink href={`/book-consultation${country ? `?country=${country}` : ""}`} variant="primary">Book Free Consultation</ButtonLink>
            </div>
          </div>
        )}

        <Pagination page={Math.min(page, Math.max(totalPages, 1))} totalPages={totalPages} basePath="/universities" query={query} />
      </section>
    </>
  );
}
