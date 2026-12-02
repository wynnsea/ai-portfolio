// Panggilan terjemahan otomatis (Gemini) dari panel admin ke /api/admin/translate.
import { getAdminClient } from "@/lib/supabase/client";
import type { TranslatableTable } from "@/lib/i18n/content";

async function call<T>(payload: Record<string, unknown>): Promise<T> {
  const { data } = await getAdminClient().auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Sesi berakhir, silakan login lagi.");
  const res = await fetch("/api/admin/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Terjemahan gagal (${res.status}).`);
  return body as T;
}

/**
 * Terjemahkan satu baris setelah disimpan. Tidak ditunggu oleh form (berjalan di belakang):
 * kalau gagal, cukup dicatat; admin bisa mengulang lewat tombol di Pengaturan.
 */
export function translateInBackground(table: TranslatableTable, id: number) {
  call<{ outcome: string }>({ table, id }).catch((error: unknown) => {
    console.warn(`Terjemahan otomatis ${table}#${id} gagal:`, error);
  });
}

export type TranslateSummary = {
  summary: { translated: number; unchanged: number; failed: number; empty: number };
  remaining: number;
};

/** Terjemahkan semua konten yang belum punya terjemahan (atau teks Indonesianya berubah) */
export const translateMissing = (force = false) => call<TranslateSummary>({ action: "missing", force });
