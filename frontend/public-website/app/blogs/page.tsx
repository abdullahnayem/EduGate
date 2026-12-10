import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BlogCard } from "@/components/blogs/BlogCard";
import { ButtonLink } from "@/components/ui/Button";
import { PageHero } from "@/components/ui/PageHero";
import { Pagination } from "@/components/ui/Pagination";
import { getBlogCategories, getBlogs } from "@/lib/api/endpoints";
import { safe } from "@/lib/safe";
import { buildMetadata } from "@/lib/seo";
import { cn, firstParam, positiveInt } from "@/lib/utils";

const PAGE_SIZE = 9;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const sp = await searchParams;
  const meta = buildMetadata({
    title: "Blog: study abroad guides for Bangladeshi students",
    description: "Guides and updates on studying in the UK, Australia and Japan: universities, visas, scholarships and student life.",
    path: "/blogs",
  });
  return firstParam(sp.category) || firstParam(sp.page) ? { ...meta, robots: { index: false, follow: true } } : meta;
}

export default async function BlogsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const category = firstParam(sp.category)?.trim() || undefined;
  const page = positiveInt(firstParam(sp.page));
  const [categories, res] = await Promise.all([safe(getBlogCategories(), []), getBlogs({ category, page, pageSize: PAGE_SIZE })]);
  if (res.meta.totalPages > 0 && page > res.meta.totalPages) {
    redirect(`/blogs?${new URLSearchParams({ ...(category ? { category } : {}), ...(res.meta.totalPages > 1 ? { page: String(res.meta.totalPages) } : {}) })}`.replace(/\?$/, ""));
  }
  const active = categories.find((c) => c.slug === category);
  const chip = "rounded-full border px-4 py-2 text-sm font-semibold transition";

  return (
    <>
      <PageHero
        title="The EduGate blog"
        description="Practical guides for Bangladeshi students planning to study in the UK, Australia or Japan."
        crumbs={[{ name: "Home", href: "/" }, { name: "Blogs", href: "/blogs" }]}
      />
      <section className="container-page py-12 lg:py-16" aria-label="Articles">
        {categories.length > 0 && (
          <nav aria-label="Filter by category" className="flex flex-wrap gap-2">
            <Link href="/blogs" aria-current={!category ? "page" : undefined} className={cn(chip, !category ? "border-navy-900 bg-navy-900 text-white" : "border-slate-300 bg-white text-navy-900 hover:border-navy-900")}>
              All
            </Link>
            {categories.map((c) => (
              <Link key={c.slug} href={`/blogs?category=${encodeURIComponent(c.slug)}`} aria-current={category === c.slug ? "page" : undefined} className={cn(chip, category === c.slug ? "border-navy-900 bg-navy-900 text-white" : "border-slate-300 bg-white text-navy-900 hover:border-navy-900")}>
                {c.name} <span className="opacity-70">({c.postCount})</span>
              </Link>
            ))}
          </nav>
        )}
        {active && <p className="mt-6 text-slate-600" role="status">Showing articles in <strong>{active.name}</strong>.</p>}

        {res.items.length > 0 ? (
          <ul className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {res.items.map((p, i) => (
              <li key={p.id}>
                <BlogCard post={p} priority={i < 3} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 p-10 text-center">
            <h2 className="text-2xl">No articles here yet</h2>
            <p className="mt-2 text-slate-600">Check back soon, or browse all articles.</p>
            <div className="mt-5 flex justify-center"><ButtonLink href="/blogs" variant="outline">All articles</ButtonLink></div>
          </div>
        )}
        <Pagination page={res.meta.page || page} totalPages={res.meta.totalPages} basePath="/blogs" query={{ category }} />
      </section>
    </>
  );
}
