// Bahasa yang didukung website publik. Inggris = default dan tanpa prefix URL (wynnsea.my.id/),
// Indonesia di /id, Jepang di /ja. Proxy menulis ulang URL tanpa prefix ke segmen internal /en.
// Catatan: bahasa SUMBER konten database tetap Indonesia (lihat lib/i18n/content.ts), terpisah dari bahasa default URL.

export const locales = ["en", "id", "ja"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export const hasLocale = (value: string | undefined | null): value is Locale =>
  !!value && (locales as readonly string[]).includes(value);

/** Label singkat di tombol pemilih bahasa */
export const localeLabels: Record<Locale, { short: string; name: string }> = {
  id: { short: "ID", name: "Bahasa Indonesia" },
  en: { short: "EN", name: "English" },
  ja: { short: "JA", name: "日本語" },
};

/** Kode untuk <html lang>, hreflang, dan Open Graph */
export const localeMeta: Record<Locale, { html: string; og: string; dateLocale: string }> = {
  id: { html: "id", og: "id_ID", dateLocale: "id-ID" },
  en: { html: "en", og: "en_US", dateLocale: "en-US" },
  ja: { html: "ja", og: "ja_JP", dateLocale: "ja-JP" },
};

/**
 * Tambahkan prefix bahasa ke path internal.
 *   localePath("en", "/projects/x") → "/projects/x"
 *   localePath("id", "/")           → "/id"
 *   localePath("ja", "/#about")     → "/ja#about"
 */
export function localePath(lang: Locale, path: string = "/"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (lang === defaultLocale) return clean;
  if (clean === "/") return `/${lang}`;
  if (clean.startsWith("/#")) return `/${lang}${clean.slice(1)}`;
  return `/${lang}${clean}`;
}

/**
 * Pisahkan prefix bahasa dari pathname: "/ja/blog/x" → { lang: "ja", path: "/blog/x" }.
 * Prefix bahasa default juga dibuang: proxy me-rewrite "/" ke "/en", dan usePathname() bisa mengembalikan
 * path hasil rewrite itu ("/en"), yang tetap harus dianggap halaman utama.
 */
export function splitLocale(pathname: string): { lang: Locale; path: string } {
  const [, first, ...rest] = pathname.split("/");
  if (hasLocale(first)) {
    return { lang: first, path: `/${rest.join("/")}` };
  }
  return { lang: defaultLocale, path: pathname || "/" };
}

/** Apakah pathname browser adalah halaman utama (/, /en, /ja) */
export const isHomePath = (pathname: string) => splitLocale(pathname).path === "/";
