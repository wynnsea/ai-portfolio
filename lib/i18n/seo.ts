import type { Metadata } from "next";
import { site } from "@/lib/site";
import { defaultLocale, getDictionary, localeMeta, localePath, locales, type Locale } from "@/lib/i18n";

/** hreflang untuk sebuah path (tanpa prefix bahasa), mis. "/projects/x" */
export function languageAlternates(path: string): Record<string, string> {
  return {
    ...Object.fromEntries(locales.map((l) => [localeMeta[l].html, localePath(l, path)])),
    "x-default": localePath(defaultLocale, path),
  };
}

/**
 * Kartu pratinjau saat tautan dibagikan (WhatsApp, LinkedIn, X). Selalu ditulis lengkap: Next mengganti seluruh objek openGraph
 * milik layout, jadi apa pun yang tidak ditulis ulang di halaman akan hilang dari kartunya.
 *
 * Gambarnya harus JPG, karena pratinjau LinkedIn tidak menerima WebP. Tanpa sampul = public/images/og/<bahasa>.jpg. Sampul WebP
 * dikirim lewat pengoptimal gambar Next, yang mengubahnya ke JPG untuk robot yang tidak menyatakan mendukung WebP.
 */
export function shareCard({
  lang,
  path,
  title,
  description,
  cover,
  article,
}: {
  lang: Locale;
  /** Tanpa prefix bahasa, mis. "/projects/x" */
  path: string;
  title: string;
  description: string;
  cover?: { src?: string | null; alt: string };
  /** Diisi untuk halaman detail (proyek, tulisan, kegiatan) */
  article?: { publishedTime?: string };
}): Pick<Metadata, "openGraph" | "twitter"> {
  const { line1, line2 } = getDictionary(lang).hero;
  const image = cover?.src
    ? { url: `/_next/image?url=${encodeURIComponent(cover.src)}&w=1200&q=75`, alt: cover.alt }
    : { url: `/images/og/${lang}.jpg`, width: 1200, height: 630, type: "image/jpeg", alt: `${site.brand}: ${line1}${lang === "ja" ? "" : " "}${line2}`.replace("\u200b", "") };
  return {
    openGraph: {
      ...(article ? { type: "article", ...article } : { type: "website" }),
      siteName: site.brand,
      locale: localeMeta[lang].og,
      alternateLocale: locales.filter((l) => l !== lang).map((l) => localeMeta[l].og),
      title,
      description,
      url: localePath(lang, path),
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
