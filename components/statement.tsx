"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { Parallax } from "@/components/motion/parallax";
import { useSiteSettings } from "@/components/providers/site-settings-provider";
import { useI18n } from "@/components/providers/i18n-provider";

function Word({ children, progress, range }: { children: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.15, 1]);
  return (
    <motion.span style={{ opacity }} className="mr-[0.25em] inline-block">
      {children}
    </motion.span>
  );
}

/** Section transisi: teks menyala kata demi kata mengikuti scroll, dengan nama katakana (ワヤン) parallax di belakang. */
export function Statement() {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const { lang, t } = useI18n();
  // Bahasa Jepang tidak memakai spasi: dipecah per frasa (setelah 、。) supaya efek menyala tetap jalan
  const words = lang === "ja" ? t.statement.text.split(/(?<=[、。：])/) : t.statement.text.split(" ");
  const nameJp = useSiteSettings().nameJp || "ワヤン";

  return (
    <section id="statement" className="relative overflow-hidden bg-white py-32 md:py-48">
      <Parallax
        offset={160}
        className="text-outline pointer-events-none absolute inset-0 flex select-none items-center justify-center"
      >
        {/* 3 karakter katakana lebar penuh: ukuran disesuaikan supaya muat selebar layar */}
        <span aria-hidden className="whitespace-nowrap font-jp text-[30vw] font-semibold leading-none tracking-[-0.04em] md:text-[26vw]">
          {nameJp}
        </span>
      </Parallax>

      <div className="relative mx-auto max-w-7xl px-6 lg:pl-24">
        <p className="mb-8 text-xs uppercase tracking-[0.25em] text-secondary">{t.statement.label}</p>
        <p
          ref={ref}
          className="max-w-5xl font-display text-[clamp(2.2rem,6vw,5rem)] leading-[1.08] tracking-[-0.01em]"
        >
          {words.map((w, i) => (
            <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
              {w}
            </Word>
          ))}
        </p>
      </div>
    </section>
  );
}
