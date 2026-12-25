"use client";

import { useEffect } from "react";

/** Elemen dengan animasi CSS yang berulang terus. `.sea-bubbles` = wadah gelembung (sea-fx.tsx) */
const LOOPS = ".caustics, .sea-float, .sea-bubbles, .tide, .sonar-sweep, .animate-ping";

/**
 * Melepas animasi CSS berulang selama elemennya di luar layar (lihat `[data-idle]` di globals.css). Kalau dibiarkan jalan,
 * browser menghitung ulang gaya semuanya di setiap frame, dan itu separuh lebih dari beban halaman.
 * Dipasang di PageContent, di dalam <Suspense> isi halaman: atributnya baru boleh ditempel setelah React menghidupkan elemennya.
 * Elemen yang menyusul ikut diawasi otomatis.
 */
export function IdleLoops() {
  useEffect(() => {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.target.toggleAttribute("data-idle", !e.isIntersecting)), {
      rootMargin: "12%",
    });
    let timer = 0;
    const watch = () => {
      timer = 0;
      document.querySelectorAll(LOOPS).forEach((el) => io.observe(el));
    };
    const later = () => {
      if (!timer) timer = window.setTimeout(watch, 250);
    };
    watch();
    const mo = new MutationObserver(later);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      clearTimeout(timer);
      mo.disconnect();
      io.disconnect();
    };
  }, []);
  return null;
}
