"use client";

import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { useI18n } from "@/components/providers/i18n-provider";

/** Teks halaman 404, mengikuti bahasa di URL (/en/..., /ja/..., atau Indonesia). */
export function NotFoundText() {
  const t = useI18n().t.notFound;
  return (
    <>
      <Reveal>
        <p className="mb-6 text-xs uppercase tracking-[0.25em] text-secondary">{t.label}</p>
      </Reveal>
      <Reveal delay={0.1}>
        <h1 className="text-[clamp(7rem,26vw,18rem)] font-[250] leading-[0.85] tracking-[-0.06em]">404</h1>
      </Reveal>
      <Reveal delay={0.2}>
        <p className="mt-8 max-w-xl text-2xl font-light leading-snug tracking-tight md:text-4xl">{t.headline}</p>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-secondary md:text-base">{t.body}</p>
      </Reveal>
    </>
  );
}

/** Tombol di halaman 404: kembali ke beranda, cari, atau tanya SEA AI. */
export function NotFoundActions() {
  const { t, href } = useI18n();
  return (
    <div className="mt-12 flex flex-wrap items-center gap-3">
      <Link href={href("/")} className="rounded-full bg-primary px-6 py-3 text-sm text-white transition-opacity hover:opacity-85">
        {t.notFound.home}
      </Link>
      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event("search:open"))}
        className="rounded-full border border-primary px-6 py-3 text-sm transition-colors hover:bg-primary hover:text-white"
      >
        {t.notFound.search}
      </button>
      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event("sea:open"))}
        className="inline-flex items-center gap-2 px-3 py-3 text-sm text-secondary transition-colors hover:text-primary"
      >
        <span className="font-jp">海</span> {t.notFound.ask}
      </button>
    </div>
  );
}
