import { Instrument_Serif, Inter_Tight, Lora, Young_Serif } from "next/font/google";

// Dipakai bersama oleh app/layout.tsx dan app/global-error.tsx (halaman error itu mengganti layout root, termasuk fontnya)

// Alternatif gratis yang mirip Aeonik (neo-grotesk, bersih & modern).
// Jika punya lisensi Aeonik, ganti dengan next/font/local (lihat README).
const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
});

// Font website publik (di-host sendiri oleh next/font, jadi lolos CSP & tanpa request ke Google):
// - Instrument Serif: judul besar (h1/h2) & teks display
// - Young Serif: judul kartu (h3)
// - Lora: teks isi & elemen UI
// Panel admin tetap memakai Inter Tight supaya tabel & form mudah dibaca.
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});
// Judul kartu (h3) baru terlihat setelah scroll: tidak perlu di-preload bersama font hero
const youngSerif = Young_Serif({
  variable: "--font-young-serif",
  subsets: ["latin"],
  weight: "400",
  preload: false,
});
// Hanya gaya normal: teks isi tidak memakai Lora miring, jadi file italic (±50 KB) tidak perlu diunduh
const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
});

/** Kelas untuk <html> */
export const fontVariables = `${interTight.variable} ${instrumentSerif.variable} ${youngSerif.variable} ${lora.variable} antialiased`;
