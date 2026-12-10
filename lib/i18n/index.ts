import id, { type Dictionary } from "./dictionaries/id";
import en from "./dictionaries/en";
import ja from "./dictionaries/ja";
import { defaultLocale, hasLocale, localeMeta, type Locale } from "./config";

export type { Dictionary };
export * from "./config";
export { fmt, fmtCount } from "./format";

const dictionaries: Record<Locale, Dictionary> = { id, en, ja };

/** Kamus teks UI untuk bahasa tertentu (dipakai di server maupun client) */
export function getDictionary(lang: string | undefined | null): Dictionary {
  return dictionaries[hasLocale(lang) ? lang : defaultLocale];
}

/** Tanggal "2026-11-19" → "19 Nov 2026" / "Nov 19, 2026" / "2026年11月19日" */
export function formatDateFor(date: string, lang: Locale): string {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return date;
  return new Intl.DateTimeFormat(localeMeta[lang].dateLocale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
}

/** Waktu baca: kolom DB berisi "5 menit baca"; angkanya diambil lalu ditulis ulang sesuai bahasa */
export function readTimeFor(readTime: string, lang: Locale): string {
  const n = readTime.match(/\d+/)?.[0];
  return n ? getDictionary(lang).blog.readTime.replace("{n}", n) : readTime;
}

/** Periode "Okt 2026 - Sekarang" ditulis dengan nama bulan & kata "Sekarang" sesuai bahasa */
export function periodFor(period: string, lang: Locale): string {
  // Teks periode ditulis dalam bahasa Indonesia (lib/site.ts)
  if (lang === "id") return period;
  const idDict = dictionaries.id.about;
  const t = dictionaries[lang].about;
  return period
    .split(" ")
    .map((word) => {
      const month = idDict.months.indexOf(word);
      if (month >= 0) return t.months[month];
      if (word === idDict.present) return t.present;
      return word;
    })
    .join(" ");
}
