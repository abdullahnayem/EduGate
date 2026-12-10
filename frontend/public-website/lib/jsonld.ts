import { mediaUrl } from "@/lib/api/shared";
import { SITE_URL } from "@/lib/env";
import type { CompanyInfo } from "@/lib/seo";

/** Organization + WebSite JSON-LD, from API settings only. */
export function organizationJsonLd(c: CompanyInfo): Record<string, unknown>[] {
  const logo = mediaUrl(c.logo);
  const phones = [c.phoneBd, c.phoneUk].filter((p): p is string => Boolean(p));
  const org: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: c.name,
    url: SITE_URL,
    ...(logo ? { logo } : {}),
    ...(c.tagline ? { slogan: c.tagline } : {}),
    ...(c.email ? { email: c.email } : {}),
    ...(phones.length ? { telephone: phones[0] } : {}),
    ...(c.social.length ? { sameAs: c.social.map((s) => s.url) } : {}),
    ...(c.email || phones.length
      ? {
          contactPoint: [
            {
              "@type": "ContactPoint",
              contactType: "customer service",
              ...(c.email ? { email: c.email } : {}),
              ...(phones.length ? { telephone: phones[0] } : {}),
            },
          ],
        }
      : {}),
  };
  const site: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: c.name,
    url: SITE_URL,
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
  return [org, site];
}
