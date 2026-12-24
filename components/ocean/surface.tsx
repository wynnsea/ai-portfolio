"use client";

/*
 * Animasi masuk bertema laut: elemen "naik dari kedalaman" (dari bawah, sedikit miring dalam 3D, samar)
 * lalu jernih saat mendekati permukaan layar. Dengan reduced motion hanya memudar masuk (diatur MotionConfig di
 * smooth-scroll.tsx). Dipakai sebagai pengganti fade-up biasa di section homepage.
 */

import { motion } from "motion/react";

export function Surface({
  children,
  from = 0,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  /** Arah arus: -1 dari kiri, 1 dari kanan, 0 lurus dari bawah */
  from?: -1 | 0 | 1;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, x: from * 70, y: 90, rotateX: 14, rotateZ: from * 2.5, scale: 0.95 }}
      whileInView={{ opacity: 1, x: 0, y: 0, rotateX: 0, rotateZ: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ type: "spring", stiffness: 60, damping: 16, mass: 0.9, delay }}
      style={{ transformPerspective: 1200 }}
    >
      {children}
    </motion.div>
  );
}
