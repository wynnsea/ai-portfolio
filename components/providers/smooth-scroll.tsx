"use client";

import { ReactLenis } from "lenis/react";
import { MotionConfig } from "motion/react";
import { ScrollManager } from "@/components/providers/scroll-manager";
import { GsapLenisSync } from "@/components/providers/gsap-lenis-sync";

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  return (
    <ReactLenis root options={{ lerp: 0.1, smoothWheel: true }}>
      <ScrollManager />
      <GsapLenisSync />
      {/* Menghormati preferensi "reduce motion" dari sistem operasi */}
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </ReactLenis>
  );
}
