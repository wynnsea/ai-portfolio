import "server-only";
import { getServiceClient } from "@/lib/supabase/server";
import { translateRow } from "@/lib/ai/translate-content";
import { TRANSLATABLE_FIELDS, type TranslatableTable } from "@/lib/i18n/content";

/**
 * Terjemahan otomatis yang "menyembuhkan diri": dipanggil (lewat after()) saat halaman dibuka.
 * Mencari konten yang belum punya terjemahan EN/JA atau teks Indonesianya berubah, lalu menerjemahkannya
 * dengan Gemini di belakang layar. Jadi konten baru dari admin, agen blog, maupun SQL manual
 * akhirnya selalu ikut terjemah tanpa perlu menekan tombol apa pun.
 *
 * Dibatasi supaya hemat: paling sering sekali per 10 menit per instance server, maksimal 12 baris per putaran.
 * Butuh SUPABASE_SERVICE_ROLE_KEY dan GEMINI_API_KEY; kalau tidak ada, fungsi ini diam saja.
 *
 * Pemanggil WAJIB `await connection()` sebelum `after(ensureTranslations)` (lihat halaman di app/(site)/[lang]),
 * supaya fungsi ini tidak pernah jalan saat prerender: Date.now() saat prerender memicu error
 * "blocking-prerender-current-time" di Cache Components.
 */

const INTERVAL_MS = 10 * 60 * 1000;
const MAX_PER_RUN = 12;
let lastRun = 0;
let running = false;

const TABLES = Object.keys(TRANSLATABLE_FIELDS) as TranslatableTable[];

export async function ensureTranslations(): Promise<void> {
  const now = Date.now();
  if (running || now - lastRun < INTERVAL_MS) return;
  const client = getServiceClient();
  if (!client || !(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY)) return;

  running = true;
  lastRun = now;
  let translated = 0;
  try {
    for (const table of TABLES) {
      const { data, error } = await client.from(table).select("id").order("id");
      if (error) {
        // Kolom i18n belum ada (migration belum dijalankan) atau tabel tidak bisa dibaca: lewati
        console.warn(`[auto-translate] ${table}: ${error.message}`);
        continue;
      }
      for (const row of data as { id: number }[]) {
        if (translated >= MAX_PER_RUN) return;
        // translateRow hanya memanggil Gemini kalau terjemahan belum ada atau teks sumber berubah
        const outcome = await translateRow(client, table, row.id).catch(() => "failed" as const);
        if (outcome === "translated") translated++;
      }
    }
  } finally {
    running = false;
    if (translated) console.log(`[auto-translate] ${translated} baris diterjemahkan`);
  }
}
