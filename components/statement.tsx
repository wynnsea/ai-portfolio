"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { Parallax } from "@/components/motion/parallax";
import { Bubbles } from "@/components/ocean/sea-fx";
import { useSiteSettings } from "@/components/providers/site-settings-provider";
import { useI18n } from "@/components/providers/i18n-provider";

/** Satu kata: redup & sedikit di bawah, lalu naik dan menyala seperti plankton saat giliran bacanya tiba */
function Word({ children, progress, range }: { children: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.12, 1]);
  const y = useTransform(progress, range, [14, 0]);
  return (
    <motion.span style={{ opacity, y }} className="mr-[0.25em] inline-block">
      {children}
    </motion.span>
  );
}

/**
 * Section 01, tepat setelah kamera menembus permukaan: kalimat perkenalan di tengah, menyala kata demi kata
 * mengikuti scroll. Gelembung naik di latar (sisa udara dari penyelaman), nama katakana samar di belakang.
 */
export function Statement() {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.5"] });
  const { lang, t } = useI18n();
  // Bahasa Jepang tidak memakai spasi: dipecah per frasa (setelah 、。) supaya efek menyala tetap jalan
  const words = lang === "ja" ? t.statement.text.split(/(?<=[、。：])/) : t.statement.text.split(" ");
  const nameJp = useSiteSettings().nameJp || "ワヤン";

  return (
    <section id="statement" className="sea-ink relative overflow-hidden py-36 md:py-56">
      <Bubbles height="110vh" />
      <Parallax
        offset={160}
        className="text-outline pointer-events-none absolute inset-0 flex select-none items-center justify-center opacity-60"
      >
        {/* 3 karakter katakana lebar penuh: ukuran disesuaikan supaya muat selebar layar */}
        <span aria-hidden className="whitespace-nowrap font-jp text-[30vw] font-semibold leading-none tracking-[-0.04em] md:text-[26vw]">
          {nameJp}
        </span>
      </Parallax>

      <div className="relative mx-auto max-w-6xl px-6 text-center lg:px-24">
        {/* Penanda: cincin sonar kecil + label */}
        <div className="mb-10 flex items-center justify-center gap-4 text-xs uppercase tracking-[0.3em] text-secondary">
          <span aria-hidden className="h-px w-10 bg-gradient-to-r from-transparent to-accent/60" />
          <span aria-hidden className="relative grid size-3 place-items-center">
            <span className="absolute inset-0 animate-ping rounded-full bg-accent/40 motion-reduce:animate-none" />
            <span className="size-1.5 rounded-full bg-accent" />
          </span>
          {t.statement.label}
          <span aria-hidden className="h-px w-10 bg-gradient-to-l from-transparent to-accent/60" />
        </div>
        <p
          ref={ref}
          className="mx-auto max-w-5xl font-display text-[clamp(2.2rem,5.6vw,4.75rem)] leading-[1.1] tracking-[-0.01em] [text-shadow:0_0_40px_rgba(167,216,242,0.25)]"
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
