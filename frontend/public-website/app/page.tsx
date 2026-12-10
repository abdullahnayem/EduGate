import type { Metadata } from "next";
import { Hero, HERO_TITLE } from "@/components/home/Hero";
import { WhyChoose } from "@/components/home/WhyChoose";
import { ServicesSection } from "@/components/home/ServicesSection";
import { FeaturedUniversities } from "@/components/home/FeaturedUniversities";
import { HowItWorks } from "@/components/home/HowItWorks";
import { Statistics } from "@/components/home/Statistics";
import { Testimonials } from "@/components/home/Testimonials";
import { LatestBlogs } from "@/components/home/LatestBlogs";
import { HomeFaqs } from "@/components/home/HomeFaqs";
import { FinalCta } from "@/components/home/FinalCta";
import { JsonLd } from "@/components/ui/JsonLd";
import {
  getBlogs, getDestinations, getFaqs, getFeaturedUniversities, getPage, getServices, getStatistics, getTestimonials,
} from "@/lib/api/endpoints";
import { getCompany } from "@/lib/data";
import { destinationCards } from "@/lib/destinations";
import { organizationJsonLd } from "@/lib/jsonld";
import { sectionByKey, sectionsWithPrefix } from "@/lib/page-sections";
import { safe } from "@/lib/safe";
import { buildMetadata } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const [company, page] = await Promise.all([getCompany(), safe(getPage("home"), null)]);
  return buildMetadata({
    title: company.defaultTitle ?? HERO_TITLE,
    description: company.defaultDescription,
    path: "/",
    seo: page?.seo ?? (company.defaultTitle ? { title: company.defaultTitle, description: company.defaultDescription, canonicalUrl: null, ogImage: null, noIndex: false } : null),
    defaultImage: company.defaultOgImage,
  });
}

export default async function HomePage() {
  const [company, destinations, home, about, services, featured, stats, testimonials, blogs, faqs] = await Promise.all([
    getCompany(),
    safe(getDestinations(), []),
    safe(getPage("home"), null),
    safe(getPage("about"), null),
    safe(getServices(), []),
    safe(getFeaturedUniversities(8), []),
    safe(getStatistics(), []),
    safe(getTestimonials(6), []),
    safe(getBlogs({ pageSize: 3 }), { items: [], meta: { page: 1, pageSize: 3, totalCount: 0, totalPages: 0 } }),
    safe(getFaqs(), []),
  ]);

  const hero = sectionByKey(home, "hero");

  return (
    <>
      <JsonLd data={organizationJsonLd(company)} />
      <Hero title={hero?.title ?? HERO_TITLE} subtitle={hero?.subtitle ?? null} cards={destinationCards(destinations)} />
      <WhyChoose reasons={sectionsWithPrefix(home, "why-")} vision={sectionByKey(about, "vision")} mission={sectionByKey(about, "mission")} />
      <ServicesSection services={services} />
      <FeaturedUniversities items={featured} />
      <HowItWorks steps={sectionsWithPrefix(home, "how-")} />
      <Statistics items={stats} />
      <Testimonials items={testimonials} />
      <LatestBlogs posts={blogs.items} />
      <HomeFaqs faqs={faqs} />
      <FinalCta />
    </>
  );
}
