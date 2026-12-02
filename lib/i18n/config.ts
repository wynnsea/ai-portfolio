// Bahasa yang didukung website publik. Indonesia = default dan tanpa prefix URL (wynnsea.my.id/),
// Inggris di /en, Jepang di /ja. Proxy menulis ulang URL tanpa prefix ke segmen internal /id.

export const locales = ["id", "en", "ja"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "id";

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
 *   localePath("id", "/projects/x") → "/projects/x"
 *   localePath("en", "/")           → "/en"
 *   localePath("ja", "/#about")     → "/ja#about"
 */
export function localePath(lang: Locale, path: string = "/"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (lang === defaultLocale) return clean;
  if (clean === "/") return `/${lang}`;
  if (clean.startsWith("/#")) return `/${lang}${clean.slice(1)}`;
  return `/${lang}${clean}`;
}

/** Pisahkan prefix bahasa dari pathname URL browser: "/en/blog/x" → { lang: "en", path: "/blog/x" } */
export function splitLocale(pathname: string): { lang: Locale; path: string } {
  const [, first, ...rest] = pathname.split("/");
  if (hasLocale(first) && first !== defaultLocale) {
    return { lang: first, path: `/${rest.join("/")}` };
  }
  return { lang: defaultLocale, path: pathname || "/" };
}

/** Apakah pathname browser adalah halaman utama (/, /en, /ja) */
export const isHomePath = (pathname: string) => splitLocale(pathname).path === "/";
