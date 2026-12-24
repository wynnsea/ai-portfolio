"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useReduced } from "@/components/motion/use-reduced";

/**
 * Gambar besar terbuka dari tengah seperti penutup jendela kapal yang digeser, sekali saat pertama terlihat.
 * Pemantau posisi ada di pembungkus luar: elemen yang masih tertutup clip-path penuh dianggap tidak terlihat oleh browser.
 */
export function Iris({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReduced();
  return (
    <motion.div initial="shut" whileInView="open" viewport={{ once: true, amount: 0.12 }} className={className}>
      <motion.div
        variants={{ shut: { clipPath: "circle(0% at 50% 38%)" }, open: { clipPath: "circle(120% at 50% 38%)" } }}
        transition={reduce ? { duration: 0 } : { duration: 1.7, ease: [0.6, 0, 0.15, 1] }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
