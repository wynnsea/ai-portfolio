import { after, connection } from "next/server";
import { ensureTranslations } from "@/lib/i18n/auto-translate";

/**
 * Komponen server tanpa tampilan untuk memicu terjemahan otomatis EN/JA di belakang layar.
 * `connection()` diisolasi di sini agar tidak memaksa seluruh isi halaman keluar dari cache
 * (error "blocking-prerender-current-time" saat prerender Cache Components).
 */
export async function AutoTranslate() {
  await connection();
  after(ensureTranslations);
  return null;
}
