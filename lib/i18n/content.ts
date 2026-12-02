// Terjemahan konten database (proyek, artikel, sertifikasi, kegiatan, pengaturan).
// Tiap tabel punya kolom `i18n jsonb` berbentuk { "en": { kolom: nilai }, "ja": { ... } }.
// Nama kolom di dalamnya sama dengan nama kolom asli (snake_case). Kolom yang kosong/belum
// diterjemahkan otomatis memakai teks bahasa Indonesia.
import type { Locale } from "./config";

export const TRANSLATED_LOCALES = ["en", "ja"] as const satisfies readonly Locale[];
export type TranslatedLocale = (typeof TRANSLATED_LOCALES)[number];

export type I18nColumn = Partial<Record<TranslatedLocale, Record<string, unknown>>> | null | undefined;

/** Kolom yang diterjemahkan per tabel. Nama produk, slug, URL, stack, dan angka tidak ikut. */
export const TRANSLATABLE_FIELDS = {
  projects: ["title", "category", "role", "duration", "summary", "overview", "challenge", "approach", "results"],
  certifications: ["title", "category", "issuer", "note"],
  activities: ["title", "role", "organizer", "description", "category"],
  posts: ["title", "category", "excerpt", "content", "seo_title", "meta_description", "keywords"],
  settings: ["role", "description", "location", "availability"],
} as const;

export type TranslatableTable = keyof typeof TRANSLATABLE_FIELDS;

const isFilled = (v: unknown) =>
  v !== null && v !== undefined && !(typeof v === "string" && !v.trim()) && !(Array.isArray(v) && v.length === 0);

/** Timpa kolom baris dengan terjemahan bahasa `lang` (kalau ada). Bahasa Indonesia = baris apa adanya. */
export function localizeRow<T extends { i18n?: I18nColumn }>(row: T, table: TranslatableTable, lang: Locale): T {
  if (lang === "id") return row;
  const tr = row.i18n?.[lang];
  if (!tr) return row;
  const out: Record<string, unknown> = { ...row };
  for (const field of TRANSLATABLE_FIELDS[table]) {
    const value = tr[field];
    if (!isFilled(value)) continue;
    // availability: objek; hanya label & detail yang diterjemahkan, status `open` tetap dari baris asli
    if (field === "availability" && typeof value === "object" && value && typeof out.availability === "object") {
      out.availability = { ...(out.availability as object), ...(value as object), open: (out.availability as { open?: boolean })?.open };
      continue;
    }
    out[field] = value;
  }
  return out as T;
}

/** Ambil nilai kolom yang perlu diterjemahkan dari sebuah baris (untuk dikirim ke Gemini) */
export function pickTranslatable(row: Record<string, unknown>, table: TranslatableTable): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of TRANSLATABLE_FIELDS[table]) {
    const value = row[field];
    if (!isFilled(value)) continue;
    out[field] = field === "availability" && value && typeof value === "object"
      ? { label: (value as { label?: string }).label ?? "", detail: (value as { detail?: string }).detail ?? "" }
      : value;
  }
  return out;
}
