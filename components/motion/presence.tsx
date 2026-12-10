"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";

/*
 * Animasi masuk/keluar standar untuk semua yang muncul setelah diklik (dropdown, panel, pesan, isi tab).
 * Dipakai bersama oleh website dan panel admin supaya geraknya seragam.
 * - Collapse: konten yang membuka/menutup → tinggi + fade (konten di bawahnya ikut bergeser halus)
 * - Swap: konten yang berganti (mis. loading → hasil, tab A → tab B) → fade silang singkat
 * Website membungkus semua ini dengan <MotionConfig reducedMotion="user"> (lihat smooth-scroll.tsx).
 */

const ease = [0.16, 1, 0.3, 1] as const;

/**
 * Panel yang membuka/menutup dengan animasi tinggi + fade.
 * Jarak ke elemen di atasnya taruh sebagai padding di `className` (mis. "pt-4"), bukan margin,
 * supaya jaraknya ikut teranimasi dan tidak "melompat".
 */
export function Collapse({
  open,
  children,
  className = "",
  outerClassName = "",
}: {
  open: boolean;
  children: React.ReactNode;
  className?: string;
  /** Kelas untuk pembungkus luar, mis. "!mt-0" di dalam container space-y-* (jarak dipindah ke padding) */
  outerClassName?: string;
}) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          key="collapse"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ height: { duration: 0.45, ease }, opacity: { duration: 0.3 } }}
          className={`overflow-hidden ${outerClassName}`}
        >
          <div className={className}>{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Ganti isi dengan fade silang: isi lama keluar dulu, lalu isi baru masuk. `id` berubah = konten berganti. */
export function Swap({ id, children, className = "" }: { id: string; children: React.ReactNode; className?: string }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={id}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.28, ease }}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

/**
 * Nilai terakhir yang terisi. Dipakai untuk isi <Collapse> yang datanya sudah dikosongkan saat menutup
 * (mis. pesan error), supaya teksnya tetap terlihat sampai animasi keluar selesai.
 */
export function useLastValue<T>(value: T | null | undefined): T | null | undefined {
  const [last, setLast] = useState(value);
  const filled = value !== null && value !== undefined && value !== "";
  if (filled && value !== last) setLast(value);
  return filled ? value : last;
}
