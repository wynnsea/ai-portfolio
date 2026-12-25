import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { SiteChrome } from "@/components/site-chrome";
import { seaThemeColor, site } from "@/lib/site";
import { fmt, getDictionary, hasLocale, localePath, locales } from "@/lib/i18n";
import { languageAlternates, shareCard } from "@/lib/i18n/seo";
import { getCachedPublicSettings } from "@/lib/public-api-cached";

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
  return {
    description,
    alternates: { canonical: localePath(lang, "/"), languages: languageAlternates("/") },
    ...shareCard({
      lang,
      path: "/",
      title: `${seoName} (${site.brand}) | ${site.role}`,
      description: fmt(t.meta.ogDescription, { seoName, brand: site.brand }),
    }),
  };
}

export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  // Saklar "Animasi intro" dibaca di server, jadi HTML pertamanya sudah benar. Database bermasalah = pakai bawaannya
  const settings = await getCachedPublicSettings(lang).catch(() => null);
  return (
    <SiteChrome lang={lang} intro={settings?.features.preloader ?? true}>
      {children}
    </SiteChrome>
  );
}
