import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { getCompany } from "@/lib/data";
import { SITE_URL } from "@/lib/env";
import { mediaUrl } from "@/lib/api/shared";
import { SITE_NAME } from "@/lib/seo";

const heading = Fraunces({ subsets: ["latin"], variable: "--font-heading", display: "swap", axes: ["opsz"] });
const body = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const viewport: Viewport = {
  themeColor: "#0b1b44",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const c = await getCompany();
  const title = c.defaultTitle ?? SITE_NAME;
  const og = mediaUrl(c.defaultOgImage);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: `%s | ${SITE_NAME}` },
    description: c.defaultDescription ?? undefined,
    applicationName: SITE_NAME,
    openGraph: { type: "website", siteName: SITE_NAME, title, description: c.defaultDescription ?? undefined, images: og ? [{ url: og }] : undefined },
    twitter: { card: og ? "summary_large_image" : "summary", title, description: c.defaultDescription ?? undefined },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable}`}>
      <body>
        <Header />
        <main id="main" tabIndex={-1} className="min-h-[60vh] outline-none">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
