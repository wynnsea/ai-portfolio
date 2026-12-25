"use client";

import { useTransition } from "react";
import { Reveal } from "@/components/motion/reveal";
import { Parallax } from "@/components/motion/parallax";
import { RippleTitle } from "@/components/ocean/ripple-title";
import type { Dictionary } from "@/lib/i18n";

/**
 * Isi halaman error, dipakai app/(site)/[lang]/error.tsx dan app/global-error.tsx. Pola yang sama dengan halaman 404: kanji besar
 * di belakang (嵐, "badai"), judul yang beriak, lalu jalan keluarnya.
 */
export function ErrorContent({
  t,
  home,
  onRetry,
}: {
  t: Dictionary;
  /** Alamat beranda; kosong = yang gagal memang berandanya */
  home?: string;
  onRetry: () => void;
}) {
  const [retrying, startRetry] = useTransition();
  return (
    <main className="sea-ink relative flex min-h-svh items-center overflow-hidden pb-24 pt-32">
      <Parallax
        offset={120}
        className="text-outline pointer-events-none absolute -right-[6vw] top-[8%] select-none font-jp text-[60vw] leading-none md:text-[42vw]"
      >
        <span aria-hidden>嵐</span>
      </Parallax>

      {/* Bisa muncul di kedalaman mana saja, termasuk di atas langit siang: bayangan teks yang sama dengan hero */}
      <div className="relative mx-auto w-full max-w-7xl px-6 [text-shadow:0_1px_3px_rgb(3_14_26/0.55),0_2px_22px_rgb(3_14_26/0.6)] lg:pl-24">
        <Reveal>
          <p className="mb-6 text-xs uppercase tracking-[0.25em] text-accent day:text-primary">{t.error.label}</p>
        </Reveal>
        <RippleTitle className="max-w-4xl text-[clamp(2.6rem,9vw,7.5rem)] leading-[1] [word-break:keep-all]">{t.error.headline}</RippleTitle>
        <Reveal delay={0.2}>
          <p className="mt-8 max-w-md text-base leading-relaxed text-primary/90">{t.error.body}</p>
        </Reveal>
        <Reveal delay={0.3} className="mt-10 flex flex-wrap items-center gap-3 [text-shadow:none]">
          <button
            type="button"
            onClick={() => startRetry(onRetry)}
            aria-busy={retrying}
            className="rounded-full bg-primary px-6 py-3 text-sm text-white transition-opacity hover:opacity-85 aria-busy:opacity-60"
          >
            {t.error.retry}
          </button>
          {/* Sengaja memuat ulang penuh, bukan <Link>: setelah error, keadaan aplikasinya tidak bisa dipercaya */}
          {home && (
            <a href={home} className="rounded-full border border-primary/60 px-6 py-3 text-sm transition-colors hover:bg-primary hover:text-white">
              {t.notFound.home}
            </a>
          )}
        </Reveal>
      </div>
    </main>
  );
}
