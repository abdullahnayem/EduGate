import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogCard } from "@/components/blogs/BlogCard";
import { Badge } from "@/components/ui/Badge";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ButtonLink } from "@/components/ui/Button";
import { JsonLd } from "@/components/ui/JsonLd";
import { MediaImage } from "@/components/ui/MediaImage";
import { RichText } from "@/components/ui/RichText";
import { getBlog } from "@/lib/api/endpoints";
import { mediaUrl } from "@/lib/api/shared";
import { SITE_URL } from "@/lib/env";
import { getCompany } from "@/lib/data";
import { buildMetadata, notFoundMetadata } from "@/lib/seo";
import { formatDate, stripHtml } from "@/lib/utils";

export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return [];
}

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlog(slug);
  if (!post) return notFoundMetadata();
  return buildMetadata({
    title: post.title,
    description: post.excerpt ?? stripHtml(post.contentHtml, 160),
    path: `/blogs/${post.slug}`,
    seo: post.seo,
    image: post.featuredImage,
    type: "article",
    publishedTime: post.publishedAt,
    modifiedTime: post.updatedAt,
  });
}

export default async function BlogPostPage({ params }: { params: Params }) {
  const { slug } = await params;
  const [post, company] = await Promise.all([getBlog(slug), getCompany()]);
  if (!post) notFound();

  const url = `${SITE_URL}/blogs/${post.slug}`;
  const image = mediaUrl(post.featuredImage);
  const logo = mediaUrl(company.logo);
  const articleLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Article",
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    headline: post.title,
    ...(post.excerpt ? { description: post.excerpt } : {}),
    ...(image ? { image: [image] } : {}),
    ...(post.publishedAt ? { datePublished: post.publishedAt } : {}),
    dateModified: post.updatedAt,
    author: { "@type": post.authorName && post.authorName !== company.name ? "Person" : "Organization", name: post.authorName ?? company.name },
    publisher: { "@type": "Organization", name: company.name, ...(logo ? { logo: { "@type": "ImageObject", url: logo } } : {}) },
    ...(post.tags.length ? { keywords: post.tags.join(", ") } : {}),
  };
  const date = formatDate(post.publishedAt);

  return (
    <>
      <JsonLd data={articleLd} />
      <article>
        <header className="bg-mist">
          <div className="container-page max-w-4xl py-10 sm:py-14">
            <Breadcrumbs
              items={[
                { name: "Home", href: "/" },
                { name: "Blogs", href: "/blogs" },
                { name: post.title, href: `/blogs/${post.slug}` },
              ]}
            />
            <div className="mt-8 flex flex-wrap items-center gap-3 text-sm text-slate-600">
              {post.categoryName && post.categorySlug && (
                <Link href={`/blogs?category=${encodeURIComponent(post.categorySlug)}`}>
                  <Badge tone="gold">{post.categoryName}</Badge>
                </Link>
              )}
              {date && <time dateTime={post.publishedAt ?? undefined}>{date}</time>}
              {post.authorName && <span>By {post.authorName}</span>}
            </div>
            <h1 className="mt-4 text-4xl leading-[1.08] sm:text-5xl">{post.title}</h1>
            {post.excerpt && <p className="mt-5 text-xl leading-9 text-slate-600">{post.excerpt}</p>}
          </div>
        </header>

        {post.featuredImage && (
          <div className="container-page max-w-4xl -mt-2 pt-8">
            <div className="relative aspect-[3/2] overflow-hidden rounded-3xl bg-navy-900 shadow-lift">
              <MediaImage media={post.featuredImage} fill priority sizes="(min-width:1024px) 896px, 100vw" className="object-cover" />
            </div>
          </div>
        )}

        <div className="container-page max-w-3xl py-12 sm:py-16">
          <RichText html={post.contentHtml} demoteHeadings={0} />
          {post.tags.length > 0 && (
            <ul className="mt-10 flex flex-wrap gap-2" aria-label="Tags">
              {post.tags.map((t) => (
                <li key={t}><Badge>{t}</Badge></li>
              ))}
            </ul>
          )}
          <p className="mt-10 border-t border-slate-200 pt-6 text-sm leading-6 text-slate-600">
            This article is for general guidance only. Rules and requirements change, so always confirm with the official source before you decide.
          </p>
        </div>
      </article>

      <section className="on-dark bg-navy-950 py-14 text-white" aria-labelledby="blog-cta">
        <div className="container-page flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <h2 id="blog-cta" className="text-3xl text-white">Have questions about your own plans?</h2>
            <p className="mt-2 text-navy-100">Talk to a counsellor. The first consultation is free.</p>
          </div>
          <ButtonLink href={`/book-consultation${post.country ? `?country=${post.country}` : ""}`} variant="gold" size="lg">Book Free Consultation</ButtonLink>
        </div>
      </section>

      {post.related.length > 0 && (
        <section className="container-page py-16" aria-labelledby="related-h">
          <h2 id="related-h" className="text-3xl">Related articles</h2>
          <ul className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {post.related.slice(0, 3).map((p) => (
              <li key={p.id}><BlogCard post={p} /></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
