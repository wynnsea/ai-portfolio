"use client";

/*
 * Efek kecil bertema air untuk section homepage:
 * - TiltCard: kartu miring 3D mengikuti kursor (motion spring) + kilau cahaya air di posisi kursor
 * - Caustics: jaring cahaya air bergerak di atas gambar/panel (CSS, lihat .caustics di globals.css)
 * - Bubbles: beberapa gelembung naik pelan (CSS), dekoratif
 * - Ping: titik sonar berdenyut, penanda "sedang dimuat" di belakang gambar (tertutup begitu gambarnya tampil)
 * Semua menghormati prefers-reduced-motion dan hanya merespons mouse (bukan sentuhan).
 */

import { useRef, type ReactNode } from "react";
import { motion, useMotionTemplate, useMotionValue, useSpring } from "motion/react";
import { useReduced } from "@/components/motion/use-reduced";

export function TiltCard({
  children,
  className = "",
  max = 7,
  glare = true,
}: {
  children: ReactNode;
  className?: string;
  /** Sudut miring maksimum (derajat) */
  max?: number;
  glare?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReduced();
  const spring = { stiffness: 160, damping: 18, mass: 0.6 };
  const rx = useSpring(0, spring);
  const ry = useSpring(0, spring);
  const gx = useMotionValue(50);
  const gy = useMotionValue(30);
  const light = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, rgb(167 216 242 / 0.2), transparent 55%)`;

  const onMove = (e: React.PointerEvent) => {
    if (reduce || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    ry.set((px - 0.5) * max * 2);
    rx.set(-(py - 0.5) * max * 2);
    gx.set(px * 100);
    gy.set(py * 100);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={reduce ? undefined : { rotateX: rx, rotateY: ry, transformPerspective: 1000 }}
      className={`group/tilt relative ${className}`}
    >
      {children}
      {/* Disembunyikan lewat CSS, bukan tidak dirender: HTML dari server harus sama dengan render pertama di browser */}
      {glare && (
        <motion.span
          aria-hidden
          style={{ background: light }}
          className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] opacity-0 transition-opacity duration-500 group-hover/tilt:opacity-100 motion-reduce:hidden"
        />
      )}
    </motion.div>
  );
}

export function Caustics({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`caustics ${className}`} />;
}

export function Ping() {
  return (
    <span aria-hidden className="absolute left-1/2 top-1/2 flex size-3 -translate-x-1/2 -translate-y-1/2">
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent/70 motion-reduce:animate-none" />
      <span className="relative inline-flex size-full rounded-full bg-accent" />
    </span>
  );
}

// Posisi/ukuran tetap (bukan acak) supaya render server & klien sama
const BUBBLES = [
  { x: "8%", s: 6, d: 9, delay: 0, sway: 10 },
  { x: "18%", s: 10, d: 12, delay: 3, sway: -14 },
  { x: "31%", s: 5, d: 8, delay: 6, sway: 8 },
  { x: "47%", s: 8, d: 11, delay: 1.5, sway: -10 },
  { x: "62%", s: 4, d: 7, delay: 4.5, sway: 12 },
  { x: "74%", s: 9, d: 13, delay: 2, sway: -8 },
  { x: "86%", s: 6, d: 10, delay: 7, sway: 14 },
  { x: "94%", s: 5, d: 9, delay: 5, sway: -12 },
];

export function Bubbles({ count = 8, height = "70vh", className = "" }: { count?: number; height?: string; className?: string }) {
  return (
    <span aria-hidden className={`sea-bubbles pointer-events-none absolute inset-0 select-none overflow-hidden ${className}`}>
      {BUBBLES.slice(0, count).map((b, i) => (
        <span
          key={i}
          className="sea-bubble"
          style={
            {
              "--x": b.x,
              "--s": `${b.s}px`,
              "--d": `${b.d}s`,
              "--delay": `${b.delay}s`,
              "--sway": `${b.sway}px`,
              "--h": height,
            } as React.CSSProperties
          }
        />
      ))}
    </span>
  );
}
