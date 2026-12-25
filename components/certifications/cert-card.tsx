"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useLenis } from "lenis/react";
import type { Certification } from "@/lib/certifications";
import { Surface } from "@/components/ocean/surface";
import { Caustics, TiltCard, Ping } from "@/components/ocean/sea-fx";
import { ProjectCover } from "@/components/projects/project-cover";
import { useI18n } from "@/components/providers/i18n-provider";
import { fmt } from "@/lib/i18n/format";
import { useSiteSettings } from "@/components/providers/site-settings-provider";

const ease = [0.16, 1, 0.3, 1] as const;

/** Tampilan penuh sertifikat. Dirender lewat portal karena parent memakai transform (parallax). */
function Lightbox({ cert, onClose }: { cert: Certification; onClose: () => void }) {
  const lenis = useLenis();
  const { t: dict } = useI18n();
  const t = dict.certifications;
  const ownerName = useSiteSettings().name;

  useEffect(() => {
    lenis?.stop();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      lenis?.start();
    };
  }, [lenis, onClose]);

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="sea-ink fixed inset-0 z-[95] flex items-center justify-center bg-abyss/75 p-4 backdrop-blur-sm md:p-10"
    >
      <motion.figure
        role="dialog"
        aria-label={fmt(t.dialog, { title: cert.title })}
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.97 }}
        transition={{ duration: 0.45, ease }}
        onClick={(e) => e.stopPropagation()}
        className="sea-panel flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-[2rem]"
      >
        {/* Tinggi minimum: sebelum gambarnya termuat, panel tidak gepeng lalu melompat */}
        <div className="relative grid min-h-[38svh] flex-1 place-items-center bg-abyss/60 md:min-h-[46svh]">
          <Ping />
          <Image
            src={cert.cover!}
            alt={fmt(t.imageAlt, { title: cert.title, name: ownerName })}
            width={1400}
            height={1400}
            sizes="(min-width: 1024px) 900px, 95vw"
            unoptimized={!cert.cover!.startsWith("/")}
            className="relative h-auto max-h-[70svh] w-auto object-contain p-3 md:p-6"
          />
        </div>
        <figcaption className="flex flex-wrap items-center justify-between gap-4 border-t border-line px-5 py-4 md:px-6">
          <div>
            <p className="text-lg font-light tracking-tight">
              {cert.title}
              {cert.score && <span className="ml-2 rounded-full bg-tertiary px-2.5 py-0.5 text-xs font-medium">{fmt(t.score, { score: cert.score })}</span>}
            </p>
            <p className="mt-0.5 text-xs text-secondary">{[cert.issuer, cert.year, cert.note].filter(Boolean).join(" · ")}</p>
          </div>
          <div className="flex items-center gap-2">
            {cert.credentialUrl && (
              <a
                href={cert.credentialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-primary px-4 py-2 text-xs transition-colors hover:bg-primary hover:text-white"
              >
                {t.verify} ↗
              </a>
            )}
            <button type="button" onClick={onClose} className="rounded-full bg-primary px-4 py-2 text-xs text-white">
              {dict.common.close}
            </button>
          </div>
        </figcaption>
      </motion.figure>
    </motion.div>,
    document.body,
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Satu sertifikat = satu baris daftar: gambar sertifikat (klik = lihat ukuran penuh) dan detailnya.
 * Dipakai di kolom kanan section Kredensial, di samping header yang menempel (sticky).
 */
export function CertRow({ cert, index }: { cert: Certification; index: number }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { t: dict } = useI18n();
  const t = dict.certifications;
  const meta = [cert.issuer, cert.year].filter(Boolean).join(" · ");

  return (
    <li className="group">
      {/* Tiap sertifikat muncul bergantian dari kiri/kanan seperti terbawa arus */}
      <Surface from={index % 2 ? 1 : -1} delay={index * 0.05}>
        <TiltCard max={4} className="rounded-[2rem]">
        <div className="sea-glass relative grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-5 overflow-hidden rounded-[2rem] p-5 sm:grid-cols-[9rem_minmax(0,1fr)] md:gap-8 md:p-7">
          <Caustics className="opacity-0 transition-opacity duration-700 [--flow:paused] group-hover:opacity-40 group-hover:[--flow:running]" />
          {/* Mutiara di sudut */}
          <span aria-hidden className="absolute right-5 top-5 pearl size-3 shadow-[0_0_16px_rgba(167,216,242,0.8)]" />
          <button
            type="button"
            onClick={() => cert.cover && setOpen(true)}
            disabled={!cert.cover}
            aria-label={cert.cover ? fmt(t.viewAria, { title: cert.title }) : undefined}
            className="sea-keep relative block aspect-[4/5] w-full overflow-hidden rounded-2xl bg-white shadow-[0_18px_40px_-20px_rgba(0,0,0,0.7)] ring-1 ring-white/30 transition-transform duration-700 ease-expo enabled:cursor-zoom group-hover:-rotate-2 group-hover:scale-[1.03]"
          >
            {cert.cover ? (
              <Image
                src={cert.cover}
                alt=""
                fill
                sizes="144px"
                unoptimized={!cert.cover.startsWith("/")}
                className="object-contain p-2 transition-transform duration-[1200ms] ease-expo group-hover:scale-[1.04]"
              />
            ) : (
              <ProjectCover project={cert} index={index} className="h-full w-full" sizes="144px" />
            )}
          </button>

          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-xs text-secondary">
              <span className="tabular-nums">{pad(index + 1)}</span>
              <span aria-hidden className="h-px w-6 bg-primary/30" />
              <span>{cert.category}</span>
              {cert.titleJp && <span className="font-jp">{cert.titleJp}</span>}
            </p>
            <h3 className="mt-2 text-2xl font-light leading-tight tracking-tight md:text-3xl">{cert.title}</h3>
            {meta && <p className="mt-1.5 text-sm text-secondary">{meta}</p>}
            {cert.note && <p className="mt-3 max-w-lg text-sm leading-relaxed text-secondary">{cert.note}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 font-sans text-xs">
              {cert.score && (
                <span className="rounded-full bg-primary px-3 py-1 font-medium text-white">{fmt(t.score, { score: cert.score })}</span>
              )}
              {cert.cover && (
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  className="inline-flex items-center gap-1.5 border-b border-primary pb-0.5 font-medium text-primary"
                >
                  {dict.common.view} <span aria-hidden>↗</span>
                </button>
              )}
              {cert.credentialUrl && (
                <a
                  href={cert.credentialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 border-b border-line pb-0.5 text-secondary transition-colors hover:border-primary hover:text-primary"
                >
                  {t.verify} <span aria-hidden>↗</span>
                </a>
              )}
            </div>
          </div>
        </div>
        </TiltCard>
      </Surface>

      <AnimatePresence>{open && cert.cover && <Lightbox cert={cert} onClose={close} />}</AnimatePresence>
    </li>
  );
}
