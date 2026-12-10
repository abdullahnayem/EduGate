import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ButtonLink } from "@/components/ui/Button";
import { MediaImage } from "@/components/ui/MediaImage";
import { RichText } from "@/components/ui/RichText";
import { getService } from "@/lib/api/endpoints";
import { ServiceIcon } from "@/lib/icons";
import { buildMetadata, notFoundMetadata } from "@/lib/seo";

export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return [];
}

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const s = await getService(slug);
  if (!s) return notFoundMetadata();
  return buildMetadata({ title: s.title, description: s.summary, path: `/services/${s.slug}`, seo: s.seo, image: s.image });
}

export default async function ServicePage({ params }: { params: Params }) {
  const { slug } = await params;
  const s = await getService(slug);
  if (!s) notFound();
  return (
    <>
      <header className="bg-mist">
        <div className="container-page py-10 sm:py-14">
          <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Services", href: "/services" }, { name: s.title, href: `/services/${s.slug}` }]} />
          <div className="mt-8 flex items-start gap-5">
            <span className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-navy-900 text-gold-400">
              <ServiceIcon name={s.icon} className="h-8 w-8" />
            </span>
            <div>
              <h1 className="text-4xl leading-tight sm:text-5xl">{s.title}</h1>
              {s.summary && <p className="mt-4 max-w-3xl text-xl leading-9 text-slate-600">{s.summary}</p>}
            </div>
          </div>
        </div>
      </header>
      <div className="container-page grid max-w-5xl gap-12 py-14 lg:grid-cols-[1fr_20rem]">
        <div>
          {s.image && (
            <div className="relative mb-8 aspect-[3/2] overflow-hidden rounded-2xl">
              <MediaImage media={s.image} fill sizes="(min-width:1024px) 640px, 100vw" className="object-cover" />
            </div>
          )}
          <RichText html={s.descriptionHtml} demoteHeadings={1} />
          {s.offerings.length > 0 && (
            <>
              <h2 className="text-3xl">What is included</h2>
              <ul className="mt-5 space-y-3">
                {s.offerings.map((o) => (
                  <li key={o} className="flex gap-3 text-lg text-slate-700">
                    <Check aria-hidden className="mt-1.5 h-5 w-5 shrink-0 text-gold-700" />
                    {o}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <aside className="h-fit rounded-2xl border border-navy-100 bg-mist p-6 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl">Talk to a counsellor</h2>
          <p className="mt-2 text-slate-600">Free consultation. We will explain your options clearly, with no obligation.</p>
          <ButtonLink href="/book-consultation" variant="primary" className="mt-5 w-full">Book Free Consultation</ButtonLink>
        </aside>
      </div>
    </>
  );
}
