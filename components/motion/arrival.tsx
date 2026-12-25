"use client";

import { useLayoutEffect } from "react";
import { arrive, leave, pending } from "@/components/motion/wave-ride";

/*
 * Penanda untuk ombak pindah halaman (wave-ride.ts), dipasang di PageContent. Efek layout berjalan setelah elemennya terpasang tapi
 * sebelum digambar, jadi isi halaman baru tidak sempat terlihat di posisi yang salah.
 */

/** Isi halaman sudah terpasang. Berjalan lagi saat halamannya dibuka kembali lewat tombol kembali */
export function Arrival() {
  useLayoutEffect(() => {
    arrive();
    return leave;
  }, []);
  return null;
}

/** Isi halaman masih dimuat */
export function Pending() {
  useLayoutEffect(pending, []);
  return null;
}
