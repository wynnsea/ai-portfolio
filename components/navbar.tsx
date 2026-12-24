"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp } from "lucide-react";
import { useLenis } from "lenis/react";
import { site } from "@/lib/site";
import { useSiteSettings } from "@/components/providers/site-settings-provider";
import { useIntro } from "@/components/providers/intro-provider";
import { useI18n } from "@/components/providers/i18n-provider";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Bubbles } from "@/components/ocean/sea-fx";
import { isHomePath } from "@/lib/i18n/config";
import { fmt } from "@/lib/i18n/format";
import type { Dictionary } from "@/lib/i18n";

// Kunci label menu di kamus untuk tiap anchor section
const NAV_KEYS: Record<string, keyof Dictionary["nav"]> = {
  "#about": "about",
  "#projects": "projects",
  "#certifications": "certifications",
  "#activities": "activities",
  "#blog": "blog",
  "#job-match": "jobMatch",
  "#ecosystem": "ecosystem",
  "#contact": "contact",
};

const ease = [0.16, 1, 0.3, 1] as const;

export function Navbar() {
  const { done } = useIntro();
  const settings = useSiteSettings();
  const [open, setOpen] = useState(false);
  const lenis = useLenis();
  const pathname = usePathname();
  const isHome = isHomePath(pathname ?? "/");
  const { t, href } = useI18n();
  const label = (hash: string, fallback: string) => (NAV_KEYS[hash] ? t.nav[NAV_KEYS[hash]] : fallback);
  const [active, setActive] = useState<string | null>(null);

  // Penanda menu aktif: section terakhir yang bagian atasnya sudah melewati 40% tinggi layar
  useEffect(() => {
    if (!isHome) return;
    const hashes = [...site.nav.map((item) => item.href), "#contact"];
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.4;
      let found: string | null = null;
      for (const hash of hashes) {
        const el = document.querySelector(hash);
        if (el && el.getBoundingClientRect().top <= line) found = hash;
      }
      setActive(found);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [isHome]);
  const current = isHome ? active : null;

  // Sembunyi saat scroll ke bawah, muncul lagi saat scroll ke atas (selalu tampil di dekat puncak halaman)
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const delta = y - last;
      if (y < 80) setHidden(false);
      else if (delta > 6) setHidden(true);
      else if (delta < -6) setHidden(false);
      if (Math.abs(delta) > 6 || y < 80) last = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  // Homepage desktop: setelah hero lewat, navbar pindah jadi dock di bawah layar (seperti papan di dermaga)
  const [pastHero, setPastHero] = useState(false);
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onMq = () => setDesktop(mq.matches);
    let frame = 0;
    const update = () => {
      frame = 0;
      setPastHero(window.scrollY > window.innerHeight * 0.8);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    onMq();
    update();
    mq.addEventListener("change", onMq);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      mq.removeEventListener("change", onMq);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  const docked = isHome && desktop && pastHero && done;
  const showBar = (!hidden || open) && !docked;

  // Di halaman utama: smooth scroll ke section. Di halaman lain: navigasi biasa ke "/#section".
  const go = (hash: string) => (e: React.MouseEvent) => {
    const wasOpen = open;
    setOpen(false);
    if (!isHome) return;
    e.preventDefault();
    const scroll = () => lenis?.scrollTo(hash === "#home" ? 0 : hash, { offset: -24, duration: 1.4, force: true });
    // Kalau dipanggil dari menu mobile, tunggu kunci scroll dilepas dulu
    if (wasOpen) setTimeout(scroll, 60);
    else scroll();
  };

  // Menu mobile: kunci scroll halaman, tutup dengan Esc, dan tutup otomatis saat layar melebar ke desktop
  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    document.documentElement.dataset.menu = "open"; // dipakai CSS untuk menyembunyikan tombol SEA AI
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onResize = () => desktop.matches && setOpen(false);
    window.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onResize);
    return () => {
      lenis?.start();
      document.documentElement.style.overflow = "";
      delete document.documentElement.dataset.menu;
      window.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onResize);
    };
  }, [open, lenis]);

  return (
    <>
    <motion.header
      initial={{ y: -40, opacity: 0 }}
      animate={done ? { y: 0, opacity: 1 } : undefined}
      transition={{ duration: 0.8, ease, delay: 0.5 }}
      // HP & tablet: bar penuh selebar layar. Desktop (≥1024px): pil yang memakai kontainer
      // konten utama (max-w-7xl, px-6, lg:pl-24) supaya tepinya sejajar dengan isi section.
      className="sea-ink pointer-events-none fixed inset-x-0 top-0 z-50 lg:pt-4"
    >
      <div className="lg:mx-auto lg:max-w-7xl lg:px-6 lg:pl-24">
      <motion.nav
        animate={{ y: showBar ? 0 : -110, opacity: showBar ? 1 : 0 }}
        transition={{ duration: 0.45, ease }}
        className={`pointer-events-auto flex w-full items-center justify-between gap-6 border-b border-line/80 px-6 py-3 backdrop-blur-md transition-colors md:py-4 lg:rounded-full lg:border-0 lg:bg-white lg:py-4 lg:pl-10 lg:pr-8 lg:shadow-[0_14px_40px_-18px_rgba(0,0,0,0.6)] lg:ring-1 lg:ring-line/80 ${
          open ? "bg-deep/95" : "bg-white"
        }`}
      >
        <div className="flex min-w-0 items-center gap-6 xl:gap-10">
          <Link
            href={href("/")}
            onClick={go("#home")}
            aria-label={fmt(t.nav.homeAria, { brand: settings.brand })}
            className="shrink-0"
          >
            {/* Wordmark Wynnsea (rasio 539×210) */}
            <Image
              src="/brand/wynnsea-sea-swash.svg"
              alt={settings.brand}
              width={539}
              height={210}
              priority
              unoptimized
              className="h-8 w-auto brightness-0 invert md:h-9"
            />
          </Link>
          {/* Menu lengkap hanya di layar lebar (≥1024px) agar 5 item muat tanpa terpotong */}
          <ul className="hidden items-center gap-4 text-sm text-primary lg:flex xl:gap-6">
            {site.nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={href(`/${item.href}`)}
                  onClick={go(item.href)}
                  aria-current={current === item.href ? "location" : undefined}
                  className={`group relative whitespace-nowrap py-1 transition-colors ${current === item.href ? "font-medium text-primary" : current ? "text-secondary hover:text-primary" : ""}`}
                >
                  {label(item.href, item.label)}
                  <span
                    className={`absolute inset-x-0 -bottom-0.5 h-px bg-primary transition-transform duration-500 ease-expo ${
                      current === item.href ? "origin-left scale-x-100" : "origin-right scale-x-0 group-hover:origin-left group-hover:scale-x-100"
                    }`}
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex shrink-0 items-center gap-2 md:gap-5">
          {/* Cari & pilih bahasa: tinggi, padding, border, dan huruf sama supaya sejajar */}
          <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              window.dispatchEvent(new Event("search:open"));
            }}
            aria-label={t.nav.searchAria}
            className="flex h-10 w-10 items-center justify-center gap-2 rounded-full border border-line font-sans text-xs text-primary transition-colors hover:border-primary md:w-auto md:px-4 lg:w-10 lg:px-0 xl:w-auto xl:px-4"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <span className="hidden md:inline lg:hidden xl:inline">{t.nav.search}</span>
            <kbd className="hidden rounded bg-tertiary px-1.5 py-0.5 text-[10px] text-secondary xl:inline">⌘K</kbd>
          </button>
          {/* Pemilih bahasa: dropdown "ID ▾" */}
          <div className="hidden lg:block">
            <LanguageSwitcher hash={current} />
          </div>
          </div>
          <Link
            href={href("/#contact")}
            onClick={go("#contact")}
            className="hidden items-center gap-1.5 whitespace-nowrap border-b border-primary pb-0.5 text-sm font-medium md:inline-flex lg:hidden xl:inline-flex"
          >
            {t.nav.talk} <span aria-hidden>↗</span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
            className="relative flex size-10 flex-col items-center justify-center gap-1.5 lg:hidden"
          >
            <span className={`h-px w-6 bg-primary transition-transform duration-300 ${open ? "translate-y-[3.5px] rotate-45" : ""}`} />
            <span className={`h-px w-6 bg-primary transition-transform duration-300 ${open ? "-translate-y-[3.5px] -rotate-45" : ""}`} />
          </button>
        </div>
      </motion.nav>
      </div>

      {/* Menu mobile & tablet: kartu membulat di bawah pil navbar */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            data-lenis-prevent
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.35, ease }}
            className="sea-panel pointer-events-auto relative flex h-[calc(100svh-4rem)] origin-top flex-col overflow-y-auto px-6 pb-8 md:h-[calc(100svh-4.5rem)] lg:hidden"
          >
            <Bubbles count={6} height="95svh" />
            <ul className="relative flex-1 pt-2">
              {[...site.nav, { label: t.nav.contact, href: "#contact" }].map((item, i) => (
                <motion.li
                  key={item.href}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease, delay: 0.05 + i * 0.04 }}
                  className="border-b border-line last:border-0"
                >
                  <Link
                    href={href(`/${item.href}`)}
                    onClick={go(item.href)}
                    aria-current={current === item.href ? "location" : undefined}
                    className={`flex items-center justify-between py-4 text-2xl tracking-tight md:py-5 md:text-3xl ${current === item.href ? "font-normal" : "font-light"}`}
                  >
                    <span className="flex items-center gap-3">
                      {current === item.href && (
                        <span aria-hidden className="size-2 rounded-full bg-lantern shadow-[0_0_10px_2px_rgba(255,176,103,0.7)]" />
                      )}
                      {label(item.href, item.label)}
                    </span>
                    <span aria-hidden className="text-base text-secondary">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </Link>
                </motion.li>
              ))}
            </ul>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.35 }}
              className="relative mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <LanguageSwitcher hash={current} placement="up" onNavigate={() => setOpen(false)} />
              <a href={`mailto:${settings.email}`} className="text-sm text-secondary underline-offset-4 hover:underline">
                {settings.email}
              </a>
              <Link
                href={href("/#contact")}
                onClick={go("#contact")}
                className="w-fit rounded-full bg-primary px-5 py-2.5 text-sm text-white md:hidden"
              >
                {t.nav.talk} ↗
              </Link>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>

    {/* Dock bawah (homepage, desktop, setelah hero): menu section + kembali ke atas. Palet laut. */}
    <AnimatePresence>
      {docked && (
        <motion.nav
          key="dock"
          aria-label={t.nav.dockAria}
          initial={{ y: 90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 90, opacity: 0 }}
          transition={{ duration: 0.6, ease }}
          className="sea-ink fixed inset-x-0 bottom-5 z-50 flex justify-center px-6"
        >
          <div className="flex items-center gap-1 rounded-full bg-white p-1.5 font-sans text-[13px] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.8)] ring-1 ring-line backdrop-blur-md">
            {[...site.nav, { label: t.nav.contact, href: "#contact" }].map((item) => {
              const isActive = current === item.href;
              return (
                <Link
                  key={item.href}
                  href={href(`/${item.href}`)}
                  onClick={go(item.href)}
                  aria-current={isActive ? "location" : undefined}
                  className={`relative whitespace-nowrap rounded-full px-3.5 py-2 transition-colors duration-500 xl:px-4 ${
                    isActive ? "text-primary" : "text-secondary hover:text-primary"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="dock-active"
                      transition={{ duration: 0.6, ease }}
                      className="absolute inset-0 -z-10 rounded-full bg-tertiary ring-1 ring-line"
                    >
                      {/* Titik lentera di atas menu aktif */}
                      <span aria-hidden className="absolute -top-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-lantern shadow-[0_0_10px_2px_rgba(255,176,103,0.7)]" />
                    </motion.span>
                  )}
                  {label(item.href, item.label)}
                </Link>
              );
            })}
            <span aria-hidden className="mx-1 h-5 w-px bg-line" />
            <button
              type="button"
              onClick={() => lenis?.scrollTo(0, { duration: 1.6 })}
              aria-label={t.nav.backToTop}
              className="grid size-9 place-items-center rounded-full text-secondary transition-colors hover:bg-tertiary hover:text-primary"
            >
              <ArrowUp aria-hidden className="size-4" strokeWidth={1.8} />
            </button>
          </div>
        </motion.nav>
      )}
    </AnimatePresence>
    </>
  );
}
