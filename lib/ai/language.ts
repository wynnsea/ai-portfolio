// Bahasa jawaban fitur AI (SEA AI, Explain, TL;DR, Job Match) mengikuti bahasa halaman yang dibuka pengunjung.
// Prompt utama tetap ditulis dalam bahasa Indonesia; instruksi di sini ditempel di akhir supaya menang.
import { hasLocale, type Locale } from "@/lib/i18n/config";

/** Ambil bahasa dari body request; nilai tidak dikenal = Indonesia */
export const parseLocale = (value: unknown): Locale => (typeof value === "string" && hasLocale(value) ? value : "id");

export function languageInstruction(lang: Locale): string {
  if (lang === "en") {
    return `

BAHASA JAWABAN (PALING PENTING, MENGALAHKAN SEMUA ATURAN GAYA BAHASA DI ATAS):
- Pengunjung membuka website versi bahasa Inggris. Tulis SELURUH teks jawaban (termasuk label tombol) dalam bahasa Inggris yang profesional, hangat, dan natural. Jangan pakai bahasa Indonesia.
- Sebut pemilik website dengan namanya (hindari kata ganti bergender); sapa pembaca dengan "you".
- Nama produk, nama proyek, dan istilah teknis tetap ditulis apa adanya.`;
  }
  if (lang === "ja") {
    return `

BAHASA JAWABAN (PALING PENTING, MENGALAHKAN SEMUA ATURAN GAYA BAHASA DI ATAS):
- Pengunjung membuka website versi bahasa Jepang. Tulis SELURUH teks jawaban (termasuk label tombol) dalam bahasa Jepang yang natural dan ramah dengan gaya です・ます (tidak terlalu kaku). Jangan pakai bahasa Indonesia.
- Sebut pemilik website dengan namanya + さん.
- Nama produk, nama proyek, dan istilah teknis boleh tetap dalam huruf Latin.`;
  }
  return "";
}

/** Pesan error API yang dibaca pengunjung */
export const aiMessages: Record<Locale, { jdTooShort: string; notAJob: string; notFound: string; invalid: string; empty: string; busy: string }> = {
  id: {
    jdTooShort: "Deskripsi lowongan terlalu pendek.",
    notAJob: "Teks ini sepertinya bukan lowongan kerja. Coba tempel deskripsi lowongannya.",
    notFound: "Konten tidak ditemukan.",
    invalid: "Permintaan tidak valid.",
    empty: "Pesannya masih kosong.",
    busy: "SEA AI sedang menerima banyak permintaan. Silakan coba beberapa saat lagi.",
  },
  en: {
    jdTooShort: "The job description is too short.",
    notAJob: "This doesn't look like a job posting. Try pasting a job description.",
    notFound: "Content not found.",
    invalid: "Invalid request.",
    empty: "The message is empty.",
    busy: "SEA AI is getting a lot of requests right now. Please try again in a moment.",
  },
  ja: {
    jdTooShort: "募集要項が短すぎます。",
    notAJob: "求人情報ではないようです。募集要項を貼り付けてください。",
    notFound: "コンテンツが見つかりません。",
    invalid: "リクエストが正しくありません。",
    empty: "メッセージが空です。",
    busy: "SEA AIへのリクエストが集中しています。少し待ってからもう一度お試しください。",
  },
};
