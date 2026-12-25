import type Lenis from "lenis";

/*
 * Posisi gulir bersama. Membaca `window.scrollY` di tengah frame memaksa browser menghitung ulang gaya & tata letak kalau ada
 * yang baru berubah, dan itu penyebab utama gulir tersendat. Di sini posisinya dibaca sekali di awal frame (event scroll) atau
 * diambil dari Lenis, lalu dipakai semua yang bergerak mengikuti gulir: navbar, laut 3D, ubur-ubur, pengukur kedalaman.
 */
let top: number | null = null;

export const scrollTop = () => (top ??= window.scrollY);

if (typeof window !== "undefined") {
  window.addEventListener("scroll", () => (top = window.scrollY), { passive: true, capture: true });
}

/** Lenis mengabari posisi barunya di frame yang sama, sebelum event scroll browser datang */
export const followLenis = (lenis: Lenis) => lenis.on("scroll", (l: Lenis) => (top = l.scroll));

type Options = NonNullable<Parameters<Lenis["scrollTo"]>[1]>;

/**
 * Gulir santai untuk semua lompatan ke section (menu, Lihat karya, pencarian, SEA AI, kembali ke atas): berangkat & mendarat
 * pelan, dan makin jauh makin lama (maksimal 4 detik). Gerakan bawaan Lenis paling kencang justru di awal, jadi perjalanan
 * jauh terasa melesat. Tetap bisa disela dengan menggulir sendiri, kecuali `lock`.
 */
export function glideTo(lenis: Lenis, target: number | string, options?: Options) {
  const distance = typeof target === "number" ? target - window.scrollY : (document.querySelector(target)?.getBoundingClientRect().top ?? 0);
  const screens = Math.abs(distance) / window.innerHeight;
  lenis.scrollTo(target, { duration: Math.min(4, 1.1 + screens * 0.4), easing: (k) => (1 - Math.cos(Math.PI * k)) / 2, ...options });
}
