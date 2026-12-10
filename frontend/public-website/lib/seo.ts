import type { Metadata } from "next";
import { mediaUrl } from "@/lib/api/shared";
import type { MediaRef, PublicSettings, Seo } from "@/lib/api/types";
import { SITE_URL } from "@/lib/env";
import { truncate } from "@/lib/utils";

export const SITE_NAME = "EduGate International";

interface BuildMetadataInput {
  /** Fallback title (the layout template appends the site name). */
  title: string;
  description?: string | null;
  path: string;
  seo?: Seo | null;
  image?: MediaRef | null;
  defaultImage?: MediaRef | null;
  type?: "website" | "article";
  publishedTime?: string | null;
  modifiedTime?: string | null;
  noIndex?: boolean;
}

/** Page metadata from API SEO fields with sensible fallbacks. Canonical always uses NEXT_PUBLIC_SITE_URL. */
export function buildMetadata(input: BuildMetadataInput): Metadata {
  const { seo } = input;
  const titleText = seo?.title?.trim() || (input.title.includes(SITE_NAME) ? input.title : `${input.title} | ${SITE_NAME}`);
  const description = truncate(seo?.description?.trim() || input.description?.trim() || "", 300) || undefined;
  const canonical = `${SITE_URL}${input.path === "/" ? "" : input.path}` || SITE_URL;
  const imageUrl = mediaUrl(seo?.ogImage ?? input.image ?? input.defaultImage ?? null);
  const noIndex = Boolean(seo?.noIndex || input.noIndex);
  // API-supplied titles are already complete (they include the brand), so use them as-is.
  const title: Metadata["title"] = seo?.title?.trim()
    ? { absolute: seo.title.trim() }
    : input.title.includes(SITE_NAME)
      ? { absolute: input.title }
      : input.title;

  return {
    title,
    description,
    alternates: { canonical },
    robots: noIndex ? { index: false, follow: false } : undefined,
    openGraph: {
      type: input.type ?? "website",
      siteName: SITE_NAME,
      title: titleText,
      description,
      url: canonical,
      images: imageUrl ? [{ url: imageUrl }] : undefined,
      ...(input.type === "article"
        ? { publishedTime: input.publishedTime ?? undefined, modifiedTime: input.modifiedTime ?? undefined }
        : {}),
    },
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      title: titleText,
      description,
      images: imageUrl ? [imageUrl] : undefined,
    },
  };
}

export function notFoundMetadata(): Metadata {
  return { title: "Page not found", robots: { index: false, follow: false } };
}

/** Typed accessors for the flat public settings dictionary. */
export interface CompanyInfo {
  name: string;
  tagline: string | null;
  phoneUk: string | null;
  phoneBd: string | null;
  email: string | null;
  whatsApp: string | null;
  addressUk: string | null;
  addressBd: string | null;
  addressJp: string | null;
  hours: string | null;
  footerAbout: string | null;
  copyright: string | null;
  social: { label: string; url: string }[];
  logo: MediaRef | null;
  defaultTitle: string | null;
  defaultDescription: string | null;
  defaultOgImage: MediaRef | null;
}

function val(s: PublicSettings, key: string): string | null {
  const v = s.settings[key];
  return v && v.trim() ? v.trim() : null;
}

export function companyFromSettings(s: PublicSettings): CompanyInfo {
  const socialKeys: [string, string][] = [
    ["Social.Facebook", "Facebook"],
    ["Social.Messenger", "Messenger"],
    ["Social.Instagram", "Instagram"],
    ["Social.LinkedIn", "LinkedIn"],
    ["Social.YouTube", "YouTube"],
    ["Social.TikTok", "TikTok"],
  ];
  return {
    name: val(s, "Company.Name") ?? SITE_NAME,
    tagline: val(s, "Company.Tagline"),
    phoneUk: val(s, "Contact.PhoneUk"),
    phoneBd: val(s, "Contact.PhoneBd"),
    email: val(s, "Contact.Email"),
    whatsApp: val(s, "Contact.WhatsApp"),
    addressUk: val(s, "Contact.AddressUk"),
    addressBd: val(s, "Contact.AddressBd"),
    addressJp: val(s, "Contact.AddressJp"),
    hours: val(s, "Contact.Hours"),
    footerAbout: val(s, "Footer.About"),
    copyright: val(s, "Footer.Copyright"),
    social: socialKeys.flatMap(([key, label]) => {
      const url = val(s, key);
      return url && /^https?:\/\//i.test(url) ? [{ label, url }] : [];
    }),
    logo: s.logo,
    defaultTitle: val(s, "Seo.DefaultTitle"),
    defaultDescription: val(s, "Seo.DefaultDescription"),
    defaultOgImage: s.defaultOgImage,
  };
}

export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^+\d]/g, "")}`;
}

export function whatsAppHref(value: string): string {
  const digits = value.replace(/\D/g, "");
  return `https://wa.me/${digits}`;
}
