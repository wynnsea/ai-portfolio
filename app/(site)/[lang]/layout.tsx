import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteChrome } from "@/components/site-chrome";
import { site } from "@/lib/site";
import { fmt, getDictionary, hasLocale, localeMeta, localePath, locales } from "@/lib/i18n";
import { languageAlternates } from "@/lib/i18n/seo";

// Layout website portfolio per bahasa. Indonesia dilayani tanpa prefix (proxy menulis ulang "/" → "/id"),
// Inggris di /en dan Jepang di /ja. Grup (site) hanya pengelompokan folder.

const seoName = "Wayan Deva Adhisthanaya";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang);
  const description = fmt(t.meta.description, { seoName, brand: site.brand });
  return {
    description,
    alternates: { canonical: localePath(lang, "/"), languages: languageAlternates("/") },
    openGraph: {
      locale: localeMeta[lang].og,
      alternateLocale: locales.filter((l) => l !== lang).map((l) => localeMeta[l].og),
      description: fmt(t.meta.ogDescription, { seoName, brand: site.brand }),
      url: localePath(lang, "/"),
    },
  };
}

export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return <SiteChrome lang={lang}>{children}</SiteChrome>;
}
