import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { SiteChrome } from "@/components/site-chrome";
import { seaThemeColor, site } from "@/lib/site";
import { fmt, getDictionary, hasLocale, localeMeta, localePath, locales } from "@/lib/i18n";
import { languageAlternates } from "@/lib/i18n/seo";

// Layout website portfolio per bahasa. Inggris dilayani tanpa prefix (proxy menulis ulang "/" → "/en"),
// Indonesia di /id dan Jepang di /ja. Grup (site) hanya pengelompokan folder.

const seoName = "Wayan Deva Adhisthanaya";

export const viewport: Viewport = { themeColor: seaThemeColor.night };

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang);
  const description = fmt(t.meta.description, { seoName, brand: site.brand });
  const ogDescription = fmt(t.meta.ogDescription, { seoName, brand: site.brand });
  return {
    description,
    alternates: { canonical: localePath(lang, "/"), languages: languageAlternates("/") },
    openGraph: {
      locale: localeMeta[lang].og,
      alternateLocale: locales.filter((l) => l !== lang).map((l) => localeMeta[l].og),
      description: ogDescription,
      url: localePath(lang, "/"),
    },
    // Ditulis ulang di sini: tanpa ini semua bahasa mewarisi deskripsi kartu dari layout root
    twitter: {
      card: "summary_large_image",
      title: `${seoName} (${site.brand}) | ${site.role}`,
      description: ogDescription,
      images: ["/opengraph-image"],
    },
  };
}

export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return <SiteChrome lang={lang}>{children}</SiteChrome>;
}
