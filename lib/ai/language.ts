// Bahasa jawaban fitur AI (SEA AI, Explain, TL;DR, Job Match) mengikuti bahasa halaman yang dibuka pengunjung.
// Prompt utama tetap ditulis dalam bahasa Indonesia; instruksi di sini ditempel di akhir supaya menang.
import { hasLocale, type Locale } from "@/lib/i18n/config";

/** Ambil bahasa dari body request; nilai tidak dikenal = Indonesia */
export const parseLocale = (value: unknown): Locale => (typeof value === "string" && hasLocale(value) ? value : "id");

export function languageInstruction(lang: Locale): string {
  if (lang === "en") {
    return `

BAHASA JAWABAN (PALING PENTING, MENGALAHKAN SEMUA ATURAN GAYA BAHASA DI ATAS):
- Pengunjung membuka website versi bahasa Inggris. Tulis SELURUH teks jawaban (termasuk label tombol) dalam bahasa Inggris yang santai, hangat, dan natural. Jangan pakai bahasa Indonesia.
- Ganti sebutan "bos saya/si bos" dengan "my boss" atau nama pemilik website, dan sapa pembaca dengan "you".
- Nama produk, nama proyek, dan istilah teknis tetap ditulis apa adanya.`;
  }
  if (lang === "ja") {
    return `

BAHASA JAWABAN (PALING PENTING, MENGALAHKAN SEMUA ATURAN GAYA BAHASA DI ATAS):
- Pengunjung membuka website versi bahasa Jepang. Tulis SELURUH teks jawaban (termasuk label tombol) dalam bahasa Jepang yang natural dan ramah dengan gaya です・ます (tidak terlalu kaku). Jangan pakai bahasa Indonesia.
- Ganti sebutan "bos saya/si bos" dengan nama pemilik website + さん.
- Nama produk, nama proyek, dan istilah teknis boleh tetap dalam huruf Latin.`;
  }
  return "";
}

/** Pesan error API yang dibaca pengunjung */
export const aiMessages: Record<Locale, { jdTooShort: string; notAJob: string; notFound: string; invalid: string; empty: string }> = {
  id: {
    jdTooShort: "Deskripsi lowongan terlalu pendek",
    notAJob: "Teks ini kayaknya bukan lowongan kerja. Coba tempel deskripsi lowongan ya.",
    notFound: "Konten tidak ditemukan",
    invalid: "Permintaan tidak valid",
    empty: "Pesan kosong",
  },
  en: {
    jdTooShort: "The job description is too short",
    notAJob: "This doesn't look like a job posting. Try pasting a job description.",
    notFound: "Content not found",
    invalid: "Invalid request",
    empty: "Empty message",
  },
  ja: {
    jdTooShort: "募集要項が短すぎます",
    notAJob: "求人情報ではないようです。募集要項を貼り付けてください。",
    notFound: "コンテンツが見つかりません",
    invalid: "リクエストが正しくありません",
    empty: "メッセージが空です",
  },
};
