"use client";

/*
 * Preloader: satu lentera kertas (chōchin bertuliskan 海) menyala di atas laut malam.
 * Persentase ada di label kertas yang tergantung di bawah lentera, ucapan multibahasa berganti di atasnya,
 * dan pantulan lentera bergoyang di air. Klik di mana saja (atau tombol "lewati") langsung menutup intro.
 * Saat selesai: lentera naik ke langit, tirai memudar memperlihatkan laut WebGL di belakangnya.
 */

import { useEffect, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { site } from "@/lib/site";
import { useSiteSettings } from "@/components/providers/site-settings-provider";
import { useI18n } from "@/components/providers/i18n-provider";

const FIRST_MS = 650;
const STEP_MS = 200;
const LAST_MS = 1000;

const greetings = site.greetings;
const TOTAL_MS = FIRST_MS + STEP_MS * (greetings.length - 2) + LAST_MS;
const ease = [0.76, 0, 0.24, 1] as const;

/** Lentera kertas: rangka bambu tipis, kertas washi bercahaya, tutup atas & bawah gelap */
function Lantern() {
  return (
    <svg viewBox="0 0 120 170" aria-hidden className="h-full w-full overflow-visible">
      <defs>
        <radialGradient id="pl-paper" cx="50%" cy="48%" r="60%">
          <stop offset="0%" stopColor="#fff4dc" />
          <stop offset="45%" stopColor="#ffd08a" />
          <stop offset="100%" stopColor="#e07a2c" />
        </radialGradient>
      </defs>
      {/* tali gantung */}
      <path d="M60 -400 V14" stroke="#c9b99a" strokeOpacity="0.45" strokeWidth="1" />
      {/* tutup atas */}
      <rect x="38" y="12" width="44" height="12" rx="3" fill="#2a1d14" />
      {/* badan kertas */}
      <path d="M40 24 C10 40 6 120 40 146 L80 146 C114 120 110 40 80 24 Z" fill="url(#pl-paper)" />
      {/* rusuk bambu */}
      {[38, 52, 66, 80, 94, 108, 122, 136].map((y) => {
        const w = 50 - Math.abs(y - 85) * 0.42;
        return <path key={y} d={`M${60 - w} ${y} Q60 ${y + 3} ${60 + w} ${y}`} stroke="#b45a1e" strokeOpacity="0.35" strokeWidth="1" fill="none" />;
      })}
      {/* aksara 海 */}
      <text x="60" y="98" textAnchor="middle" fontSize="40" fill="#8a2f12" fillOpacity="0.85" style={{ fontFamily: "var(--font-jp)" }}>
        海
      </text>
      {/* tutup bawah + jumbai */}
      <rect x="40" y="146" width="40" height="10" rx="3" fill="#2a1d14" />
      <path d="M60 156 V170" stroke="#c94a2a" strokeWidth="2" />
    </svg>
  );
}

export function Preloader({ onComplete }: { onComplete: () => void }) {
  const { t } = useI18n();
  const settings = useSiteSettings();
  const [index, setIndex] = useState(0);
  const progress = useMotionValue(0);
  const counter = useTransform(progress, (v) => `${Math.round(v)}%`);
  const isLast = index === greetings.length - 1;

  // Ganti ucapan satu per satu, lalu beri tahu provider bahwa intro selesai
  useEffect(() => {
    if (isLast) {
      const id = setTimeout(onComplete, LAST_MS);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setIndex((i) => i + 1), index === 0 ? FIRST_MS : STEP_MS);
    return () => clearTimeout(id);
  }, [index, isLast, onComplete]);

  useEffect(() => {
    const controls = animate(progress, 100, { duration: (TOTAL_MS - 250) / 1000, ease: [0.65, 0, 0.35, 1] });
    return () => controls.stop();
  }, [progress]);

  return (
    <motion.div
      data-preloader
      role="status"
      aria-label={t.common.loading}
      onClick={onComplete}
      variants={{ exit: { opacity: 0, transition: { duration: 0.9, ease, delay: 0.55 } } }}
      exit="exit"
      className="fixed inset-0 z-[100] cursor-pointer overflow-hidden bg-deep text-white night:bg-abyss"
    >
      {/* Langit: gradasi + bintang tipis (CSS, tanpa gambar) */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(1px_1px_at_12%_18%,#fff9,transparent),radial-gradient(1px_1px_at_32%_9%,#fff7,transparent),radial-gradient(1px_1px_at_58%_22%,#fff8,transparent),radial-gradient(1px_1px_at_77%_12%,#fff6,transparent),radial-gradient(1px_1px_at_88%_30%,#fff8,transparent),radial-gradient(1px_1px_at_22%_34%,#fff5,transparent),radial-gradient(1.5px_1.5px_at_66%_6%,#fffa,transparent),linear-gradient(to_bottom,transparent_55%,rgb(255_176_103/0.08)_66%,transparent_67%)]"
      />
      {/* Laut: bidang gelap dengan kilau horizontal tipis */}
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-[34%] bg-[linear-gradient(to_bottom,rgb(5_13_22/0.2),rgb(2_6_12/0.9)),repeating-linear-gradient(to_bottom,transparent_0_9px,rgb(255_255_255/0.025)_9px_10px)]"
      />

      {/* Atas: merek & tombol lewati */}
      <div className="absolute inset-x-0 top-0 flex items-center justify-between px-6 py-6 font-sans text-xs uppercase tracking-[0.2em] text-white/55 md:px-10 md:py-8">
        <span className="font-semibold tracking-[0.3em] text-white">{settings.brand}</span>
        <button
          type="button"
          onClick={onComplete}
          className="rounded-full px-4 py-2 normal-case tracking-normal text-white/80 ring-1 ring-white/20 transition-colors hover:bg-white/10 hover:text-white"
        >
          {t.common.skip}
        </button>
      </div>

      {/* Lentera + ucapan + label persentase */}
      <motion.div
        variants={{ exit: { y: "-75vh", transition: { duration: 1.4, ease } } }}
        className="absolute left-1/2 top-[18%] flex -translate-x-1/2 flex-col items-center"
      >
        <motion.p
          key={index}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: index === 0 ? 0.6 : 0.15 }}
          className={`mb-8 whitespace-nowrap font-display tracking-tight ${isLast ? "text-4xl md:text-6xl" : "text-3xl md:text-5xl"}`}
        >
          {greetings[index]}
        </motion.p>

        <motion.div
          animate={{ rotate: [-3, 3, -3] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="relative h-40 w-28 origin-top drop-shadow-[0_0_40px_rgba(255,176,103,0.55)] md:h-48 md:w-34"
        >
          {/* cahaya lentera */}
          <span aria-hidden className="absolute left-1/2 top-1/2 size-[260%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(255_176_103/0.28),transparent)]" />
          <Lantern />
          {/* label kertas berisi persentase, tergantung di bawah lentera */}
          <span className="absolute left-1/2 top-full mt-5 -translate-x-1/2 -rotate-3 bg-[#f4ead4] px-4 py-1.5 font-display text-2xl tabular-nums text-[#3b2a1c] shadow-[0_10px_24px_-10px_rgba(0,0,0,0.6)] [clip-path:polygon(0_0,100%_0,100%_86%,94%_100%,86%_88%,74%_100%,62%_90%,50%_100%,38%_88%,26%_100%,14%_90%,6%_100%,0_88%)] md:text-3xl">
            <span aria-hidden className="absolute -top-5 left-1/2 h-5 w-px bg-[#c9b99a]/60" />
            <motion.span>{counter}</motion.span>
          </span>
        </motion.div>
      </motion.div>

      {/* Pantulan lentera di air: bayangan cahaya memanjang yang bergetar */}
      <motion.span
        aria-hidden
        animate={{ scaleX: [1, 1.25, 0.9, 1], opacity: [0.55, 0.8, 0.5, 0.55] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        variants={{ exit: { opacity: 0, transition: { duration: 0.6 } } }}
        className="absolute bottom-[8%] left-1/2 h-[22%] w-10 -translate-x-1/2 bg-[repeating-linear-gradient(to_bottom,rgb(255_176_103/0.55)_0_3px,transparent_3px_9px)] blur-[3px] [mask-image:linear-gradient(to_bottom,#000,transparent)]"
      />
    </motion.div>
  );
}
