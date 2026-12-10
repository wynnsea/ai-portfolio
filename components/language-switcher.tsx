"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/providers/i18n-provider";
import { fmt } from "@/lib/i18n/format";
import { localeLabels, localePath, locales, splitLocale } from "@/lib/i18n/config";

/**
 * Pemilih bahasa berbentuk dropdown: tombol "ID ▾" lalu daftar Bahasa Indonesia / English / 日本語.
 * Membuka halaman yang sama dalam bahasa lain; di beranda, section yang sedang dibaca (`hash`)
 * ikut dibawa supaya posisi baca tidak hilang.
 * `placement="up"`: daftar muncul ke atas (dipakai di bagian bawah menu HP).
 */
export function LanguageSwitcher({
  hash,
  onNavigate,
  placement = "down",
}: {
  hash?: string | null;
  onNavigate?: () => void;
  placement?: "down" | "up";
}) {
  const { lang, t } = useI18n();
  const { path } = splitLocale(usePathname() ?? "/");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Tutup saat klik di luar atau tekan Esc
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative font-sans">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={`${t.language.label}: ${localeLabels[lang].name}`}
        className="flex h-10 items-center gap-2 rounded-full border border-line px-4 font-sans text-xs text-primary transition-colors hover:border-primary"
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" />
        </svg>
        {localeLabels[lang].short}
        <span aria-hidden className={`text-[9px] transition-transform duration-300 ease-expo ${open ? "rotate-180" : ""}`}>
          ▾
        </span>
      </button>
      {/* Muncul & hilang dengan animasi (fade + geser + skala dari arah tombol) */}
      <AnimatePresence>
      {open && (
        <motion.ul
          initial={{ opacity: 0, y: placement === "up" ? 8 : -8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: placement === "up" ? 6 : -6, scale: 0.97 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className={`absolute z-10 min-w-44 overflow-hidden rounded-2xl bg-white p-1.5 shadow-[0_20px_40px_-20px_rgba(42,86,119,0.5)] ring-1 ring-line ${
            placement === "up" ? "bottom-12 left-0 origin-bottom-left" : "right-0 top-12 origin-top-right"
          }`}
        >
          {locales.map((l) => (
            <li key={l}>
              <Link
                href={localePath(l, path) + (path === "/" && hash ? hash : "")}
                hrefLang={l}
                lang={l}
                scroll={false}
                onClick={() => {
                  setOpen(false);
                  onNavigate?.();
                }}
                aria-current={l === lang ? "true" : undefined}
                aria-label={fmt(t.language.switchTo, { name: localeLabels[l].name })}
                className={`flex items-center justify-between gap-4 rounded-xl px-3 py-2 text-sm transition-colors ${
                  l === lang ? "bg-tertiary text-primary" : "text-secondary hover:bg-tertiary hover:text-primary"
                }`}
              >
                {localeLabels[l].name}
                <span className="text-[10px] tracking-[0.1em]">{localeLabels[l].short}</span>
              </Link>
            </li>
          ))}
        </motion.ul>
      )}
      </AnimatePresence>
    </div>
  );
}
