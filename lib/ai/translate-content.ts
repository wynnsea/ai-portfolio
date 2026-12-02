// Terjemahan konten database (Indonesia → Inggris & Jepang) dengan Gemini, dipakai server saja.
// Hasilnya disimpan di kolom `i18n` tiap baris (lihat lib/i18n/content.ts) supaya cukup dibuat sekali.
import { ApiError, GoogleGenAI, ThinkingLevel } from "@google/genai";
import type { SupabaseClient } from "@supabase/supabase-js";
import { GEMINI_CHAT_MODELS, getGeminiApiKey, isThinkingLevelUnsupported } from "@/lib/ai/langchain-llm";
import { pickTranslatable, TRANSLATED_LOCALES, type I18nColumn, type TranslatableTable } from "@/lib/i18n/content";

const SYSTEM = `Kamu penerjemah profesional untuk website portfolio seorang Junior AI Engineer asal Indonesia (brand: Wynnsea).
Terjemahkan nilai-nilai di dalam JSON <sumber> dari bahasa Indonesia ke bahasa Inggris ("en") dan bahasa Jepang ("ja").

Aturan:
- Balas HANYA JSON: { "en": { ...kunci yang sama... }, "ja": { ...kunci yang sama... } }.
- Struktur harus sama persis dengan sumber: kunci sama, panjang array sama, urutan sama, tipe sama.
- Untuk array objek (mis. results {value,label} atau blok artikel {type,text,...}), terjemahkan teksnya saja.
  Jangan ubah "type", "lang", dan "code" pada blok kode; isi kode biarkan apa adanya.
- Nama orang, nama produk/proyek (mis. Wynnsea Agent, Minori AI RCR, Synseafy), nama perusahaan/kampus, singkatan teknis,
  dan nama teknologi (Next.js, RAG, LangChain, Flutter) JANGAN diterjemahkan.
- Bahasa Inggris: natural, ramah, orang pertama ("I") untuk cerita pemilik, tanpa gaya bahasa AI yang berlebihan.
- Bahasa Jepang: natural dengan gaya です・ます yang tidak terlalu kaku; istilah teknis boleh tetap huruf Latin.
- Teks pendek (judul, kategori, peran) tetap pendek. Jangan menambah atau mengurangi informasi.
- Jangan memakai tanda pisah panjang (—).`;

type Translation = Record<(typeof TRANSLATED_LOCALES)[number], Record<string, unknown>>;

/** Sidik jari teks sumber: kalau teks Indonesia tidak berubah, terjemahan (termasuk hasil edit manual) dipertahankan */
export function sourceHash(source: Record<string, unknown>): string {
  const text = JSON.stringify(source);
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/** Minta Gemini menerjemahkan objek kolom. Mengembalikan null kalau semua model gagal. */
export async function translateFields(source: Record<string, unknown>): Promise<Translation | null> {
  const apiKey = getGeminiApiKey();
  if (!apiKey || !Object.keys(source).length) return null;
  const ai = new GoogleGenAI({ apiKey });

  for (const model of GEMINI_CHAT_MODELS) {
    let thinkingLevel = ThinkingLevel.MINIMAL;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await ai.models.generateContent({
          model,
          contents: `<sumber>\n${JSON.stringify(source)}\n</sumber>`,
          config: {
            systemInstruction: SYSTEM,
            temperature: 0.2,
            httpOptions: { timeout: 60_000 },
            thinkingConfig: { thinkingLevel },
            responseMimeType: "application/json",
          },
        });
        if (!res.text) break;
        const parsed = JSON.parse(res.text) as Partial<Translation>;
        if (!parsed.en || !parsed.ja) break;
        return { en: keepShape(source, parsed.en), ja: keepShape(source, parsed.ja) };
      } catch (e) {
        if (thinkingLevel === ThinkingLevel.MINIMAL && isThinkingLevelUnsupported(e)) {
          thinkingLevel = ThinkingLevel.LOW;
          continue;
        }
        if (!(e instanceof ApiError && (e.status === 404 || e.status === 429 || e.status >= 500))) {
          console.error(`[translate] ${model} gagal:`, e instanceof Error ? e.message : e);
        }
        break;
      }
    }
  }
  return null;
}

/** Buang kunci asing & nilai yang tipenya beda dari sumber (jaga-jaga kalau model melenceng) */
function keepShape(source: Record<string, unknown>, out: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(source)) {
    const tr = out[key];
    if (tr === undefined || tr === null) continue;
    if (Array.isArray(value) !== Array.isArray(tr)) continue;
    if (Array.isArray(value) && Array.isArray(tr) && value.length !== tr.length) continue;
    if (typeof value !== typeof tr) continue;
    clean[key] = tr;
  }
  return clean;
}

export type TranslateOutcome = "translated" | "unchanged" | "failed" | "empty";

/**
 * Terjemahkan satu baris dan simpan ke kolom i18n.
 * `force`: terjemahkan ulang walaupun teks sumber tidak berubah (menimpa edit manual).
 */
export async function translateRow(
  client: SupabaseClient,
  table: TranslatableTable,
  id: number,
  force = false,
): Promise<TranslateOutcome> {
  const { data, error } = await client.from(table).select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return "failed";

  const source = pickTranslatable(data as Record<string, unknown>, table);
  if (!Object.keys(source).length) return "empty";

  const current = ((data as { i18n?: I18nColumn & { _hash?: string } }).i18n ?? {}) as Record<string, unknown>;
  const hash = sourceHash(source);
  const complete = TRANSLATED_LOCALES.every((l) => current[l] && Object.keys(current[l] as object).length);
  if (!force && complete && current._hash === hash) return "unchanged";

  const translated = await translateFields(source);
  if (!translated) return "failed";

  const { error: updateError } = await client
    .from(table)
    .update({ i18n: { ...translated, _hash: hash } })
    .eq("id", id);
  if (updateError) throw new Error(updateError.message);
  return "translated";
}
