"use client";

/*
 * Tali penyelam di halaman detail: section berurutan digantung di satu tali, dan lentera kecil turun menyusurinya
 * mengikuti bacaan. HP: tali di tepi kiri. Layar lebar: di antara kolom label dan kolom isi.
 */

import { useRef, type ReactNode } from "react";
import { motion, useScroll, useSpring, useTransform } from "motion/react";

// Batas kolom ke-4 dan ke-5 pada grid 12 kolom dengan jarak 24 px
const ROPE = "left-[6px] md:left-[calc(33.333%-4px)]";

export function DiveLine({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.6", "end 0.6"] });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 26, mass: 0.5 });
  const y = useTransform(progress, (v) => `${v * 100}%`);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <span aria-hidden className={`pointer-events-none absolute inset-y-1.5 w-[3px] -translate-x-1/2 ${ROPE}`}>
        <span className="dive-rope absolute inset-0 rounded-full [mask-image:linear-gradient(#000_85%,transparent)]" />
        <motion.span style={{ scaleY: progress }} className="absolute inset-0 origin-top rounded-full bg-gradient-to-b from-accent/0 via-accent/40 to-accent" />
        <motion.span style={{ y }} className="absolute inset-0">
          <span className="absolute left-1/2 top-0 size-32 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(255_176_103/0.24),transparent)]" />
          <span className="absolute left-1/2 top-0 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-lantern shadow-[0_0_16px_4px_rgba(255,176,103,0.65)]" />
        </motion.span>
      </span>
      {children}
    </div>
  );
}

/** Satu pemberhentian di tali: simpul menyala saat lentera melewatinya. Label menempel di layar selama isinya dibaca. */
export function DiveStop({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <section className="relative grid gap-6 pl-10 md:grid-cols-12 md:pl-0">
      <span aria-hidden className={`absolute top-0 grid size-[15px] -translate-x-1/2 place-items-center rounded-full border border-accent/70 bg-abyss ${ROPE}`}>
        <motion.span
          initial={{ opacity: 0, scale: 0.3 }}
          whileInView={{ opacity: 1, scale: 1 }}
          // Tetap menyala setelah lewat ke atas layar, padam lagi kalau digulir balik
          viewport={{ margin: "100000px 0px -40% 0px" }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="size-[7px] rounded-full bg-accent shadow-[0_0_12px_2px_rgba(167,216,242,0.8)]"
        />
      </span>
      <div className="md:col-span-4">
        <div className="md:sticky md:top-32">{label}</div>
      </div>
      {/* Jarak kanan di layar sedang: teks tidak tertutup ubur-ubur SEA AI */}
      <div className="min-w-0 md:col-span-8 md:pl-12 md:pr-16 min-[1400px]:pr-0">{children}</div>
    </section>
  );
}
