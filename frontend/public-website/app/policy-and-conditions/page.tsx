import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { RichText } from "@/components/ui/RichText";
import { getPage } from "@/lib/api/endpoints";
import { buildMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/utils";

export const revalidate = 60;

const SLUG = "policy-and-conditions";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage(SLUG);
  return buildMetadata({ title: page?.title ?? "Policy and Conditions", description: page?.summary, path: `/${SLUG}`, seo: page?.seo });
}

export default async function PolicyPage() {
  const page = await getPage(SLUG);
  if (!page) notFound();
  const updated = formatDate(page.updatedAt);
  return (
    <>
      <header className="bg-mist">
        <div className="container-page max-w-4xl py-10 sm:py-14">
          <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: page.title, href: `/${SLUG}` }]} />
          <h1 className="mt-8 text-4xl sm:text-5xl">{page.title}</h1>
          {updated && <p className="mt-3 text-sm text-slate-600">Last updated {updated}</p>}
        </div>
      </header>
      <div className="container-page max-w-3xl py-12 sm:py-16">
        <RichText html={page.htmlContent} demoteHeadings={1} />
        {page.sections.filter((s) => s.isVisible).map((s) => (
          <section key={s.id} className="mt-10">
            {s.title && <h2 className="text-2xl">{s.title}</h2>}
            <RichText html={s.bodyHtml} demoteHeadings={1} className="mt-3" />
          </section>
        ))}
      </div>
    </>
  );
}
