"use client";

import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { RippleTitle } from "@/components/ocean/ripple-title";
import { useI18n } from "@/components/providers/i18n-provider";

/** Isi halaman 404, mengikuti bahasa di URL (/id/..., /ja/..., atau Inggris). Angka 0-nya gelembung udara yang tersisa. */
export function NotFoundContent() {
  const { t: dict, href } = useI18n();
  const t = dict.notFound;
  return (
    <>
      <Reveal>
        <p className="mb-6 text-xs uppercase tracking-[0.25em] text-accent">{t.label}</p>
      </Reveal>
      <RippleTitle className="text-[clamp(7rem,26vw,18rem)] leading-[0.85]">
        <span className="sr-only">404</span>
        <span aria-hidden className="flex items-center">
          4
          <span className="sea-float mx-[0.03em] inline-block">
            <span className="air-bubble block size-[0.62em]" />
          </span>
          4
        </span>
      </RippleTitle>
      <Reveal delay={0.2}>
        <p className="mt-8 max-w-xl text-2xl leading-snug tracking-tight md:text-4xl">{t.headline}</p>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-secondary md:text-base">{t.body}</p>
      </Reveal>
      {/* Kembali ke beranda, cari, atau tanya SEA AI */}
      <Reveal delay={0.3} className="mt-12 flex flex-wrap items-center gap-3">
        <Link href={href("/")} className="rounded-full bg-primary px-6 py-3 text-sm text-white transition-opacity hover:opacity-85">
          {t.home}
        </Link>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("search:open"))}
          className="rounded-full border border-primary/60 px-6 py-3 text-sm transition-colors hover:bg-primary hover:text-white"
        >
          {t.search}
        </button>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("sea:open"))}
          className="inline-flex items-center gap-2 px-3 py-3 text-sm text-secondary transition-colors hover:text-primary"
        >
          <span className="font-jp">海</span> {t.ask}
        </button>
      </Reveal>
    </>
  );
}
