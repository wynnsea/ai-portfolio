"use client";

/*
 * Hero homepage: adegan laut WebGL (components/ocean) adalah "foto"-nya.
 * - Kiri bawah: judul besar langsung di atas air, sapaan singkat, dua ajakan (lihat karya / tanya SEA AI), angka ringkas.
 * - Kanan: lumba-lumba 3D (digambar ocean-scene.ts) berenang & melompat. Murni pemandangan: tanpa balon kata, tidak diklik.
 * - Bulan/matahari di langit: diklik untuk ganti suasana malam ↔ siang dan pindah posisi (tanpa tombol).
 * - Kanan bawah: ajakan gulir.
 * Teks selalu terang. Tanpa lapisan gelap (akan terlihat terpotong di tepi section): air dekat kamera yang digelapkan di
 * shader, ditambah bayangan halus pada teks.
 * Gerak masuk memakai GSAP dan menunggu preloader selesai; tanpa gerak (reduced motion) semuanya langsung tampil.
 */

import { useEffect, useRef, useSyncExternalStore, type CSSProperties } from "react";
import { useLenis } from "lenis/react";
import { ArrowDown } from "lucide-react";
import type { SiteSettings } from "@/lib/public-api";
import { useIntro } from "@/components/providers/intro-provider";
import { gsap, useGSAP, MOTION_OK } from "@/lib/gsap";
import { glideTo } from "@/lib/scroll";
import { useI18n } from "@/components/providers/i18n-provider";
import { fmt } from "@/lib/i18n/format";
import { setSeaMode, useSeaMode } from "@/components/ocean/sea-mode";

/**
 * Lebar baris judul terpanjang dalam em. Ukuran huruf dibagi angka ini supaya judul selalu pas dua baris di layar apa pun
 * dan tidak pernah naik ke balik navbar. Ukur ulang kalau hero.line1/line2 di kamus diganti. Jepang memakai ukurannya
 * sendiri karena boleh patah di tengah baris kedua.
 */
const TITLE_EM = { en: 6.95, id: 7.9, ja: 11 };

const noopSubscribe = () => () => {};

export function Hero({
  settings,
  projectCount,
  certificationCount,
}: {
  settings: SiteSettings;
  projectCount: number;
  certificationCount: number;
}) {
  const { done } = useIntro();
  const lenis = useLenis();
  const rootRef = useRef<HTMLElement>(null);
  const introRef = useRef<gsap.core.Timeline | null>(null);
  const seaMode = useSeaMode();
  /** Teksnya masih HTML kiriman server (halaman baru dibuka), bukan hasil pindah halaman */
  const fromServer = useSyncExternalStore(noopSubscribe, () => false, () => true);

  const { lang, t: dict, href } = useI18n();
  const t = dict.hero;
  // Huruf Jepang lebih lebar & tidak punya gaya miring asli: ukuran judul diperkecil, tanpa italic
  const isJa = lang === "ja";
  const firstName = settings.name.split(" ")[0];

  const scrollTo = (hash: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    if (lenis) glideTo(lenis, hash);
    else document.querySelector(hash)?.scrollIntoView({ behavior: "smooth" });
  };

  /** Ubur-ubur SEA AI hidup di dalam air: turun dulu ke section berikutnya, baru jendela chatnya dibuka */
  const askSea = () => {
    const open = () => window.dispatchEvent(new Event("sea:open"));
    if (!lenis) return open();
    // Dikunci selama turun: kalau disela gulir lain, onComplete tidak terpanggil dan chat tidak jadi terbuka
    glideTo(lenis, "#statement", { lock: true, onComplete: open });
  };

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();

      mm.add(MOTION_OK, () => {
        // Teks yang sudah terlihat sejak HTML pertama dibiarkan di tempatnya. Kalau disembunyikan dulu supaya bisa masuk
        // dengan animasi, ia terlihat berkedip. Selama preloader diputar teksnya memang masih tertutup
        if (!fromServer || document.documentElement.dataset.intro === "playing") {
          // y: 0 eksplisit supaya sisa transform (StrictMode) tidak terbaca sebagai px
          gsap.set(q("[data-line]"), { y: 0, yPercent: 130 });
          gsap.set(q("[data-fade]"), { autoAlpha: 0, y: 24 });

          const tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
          tl.to(q("[data-line]"), { y: 0, yPercent: 0, duration: 1.5, stagger: 0.14 }, 0)
            .to(q("[data-fade]"), { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.08 }, 0.4);
          introRef.current = tl;
          if (done) tl.play();
        }

        // Saat digulir: teks naik & memudar
        const scrub = { trigger: root, start: "top top", end: "bottom top", scrub: 1 };
        gsap.to(q("[data-copy]"), { yPercent: -14, autoAlpha: 0, ease: "none", scrollTrigger: scrub });

        return () => {
          introRef.current = null;
        };
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // Animasi masuk menunggu preloader selesai
  useEffect(() => {
    if (done) introRef.current?.play();
  }, [done]);

  return (
    <section id="home" ref={rootRef} className="relative h-svh min-h-[640px] overflow-hidden text-white">
      {/* Ganti tema: cukup klik bulan/mataharinya; diklik, ia berubah dan pindah ke sisi langit seberang. Tombol ini hanya
          area klik tak terlihat yang ditempelkan adegan laut di atasnya (data-sky-orb); posisi awalnya mengikuti rumus
          orbDirection(). Bulatan di dalamnya baru tampil kalau adegan 3D tidak tersedia (<html data-ocean-off>). */}
      <button
        type="button"
        data-sky-orb
        aria-label={seaMode === "night" ? t.toDay : t.toNight}
        onClick={() => setSeaMode(seaMode === "night" ? "day" : "night")}
        className="absolute left-[22.5%] top-[max(17%,110px)] z-20 size-[4.5rem] -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)] focus-visible:outline-none data-[live]:fixed day:left-[calc(min(100%,50%+40rem)-20rem)] [@media(max-aspect-ratio:4/5)]:left-[72.5%] [@media(max-aspect-ratio:4/5)]:top-[max(19%,110px)] [@media(max-aspect-ratio:4/5)]:day:left-[27.5%] [[data-ocean-off]_&]:transition-[left] [[data-ocean-off]_&]:duration-1000"
      >
        <span
          aria-hidden
          className="sky-orb absolute inset-[22%] hidden [[data-ocean-off]_&]:block"
        />
      </button>

      {/* Teks utama: kiri bawah, langsung di atas laut */}
      <div data-copy className="absolute inset-x-0 bottom-0 z-10 [text-shadow:0_1px_3px_rgb(3_14_26/0.55),0_2px_22px_rgb(3_14_26/0.6)]">
        <div className="mx-auto max-w-7xl px-6 pb-12 md:pb-16 lg:pl-24">
          {settings.availability?.open && (
            <p
              data-fade
              className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 font-sans text-xs text-white/90 ring-1 ring-white/15 backdrop-blur-sm"
            >
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-lantern/70" />
                <span className="relative inline-flex size-2 rounded-full bg-lantern" />
              </span>
              {settings.availability.label || t.available}
              {settings.availability.detail && <span className="text-white/75">· {settings.availability.detail}</span>}
            </p>
          )}

          <h1
            style={{ "--title-em": TITLE_EM[lang] } as CSSProperties}
            className={`drop-shadow-[0_4px_30px_rgba(0,0,0,0.35)] ${
              isJa
                ? "text-[clamp(2.4rem,6vw,5.5rem)] leading-[1.12] tracking-[0.02em] [word-break:keep-all]"
                : "text-[length:min(max(3.1rem,8.4vw),calc((100vw-3rem)/var(--title-em)),8.25rem)] leading-[0.9]"
            }`}
          >
            {/* clip-path (bukan overflow-hidden): hanya sisi bawah yang memotong, jadi bayangan & ujung huruf miring utuh */}
            <span className="block pb-[0.24em] [clip-path:inset(-0.4em_-1em_0)]">
              <span data-line className="block">
                {t.line1}
              </span>
            </span>
            <span className="-mt-[0.24em] block pb-[0.24em] [clip-path:inset(-0.4em_-1em_0)]">
              <span data-line className={`block text-accent day:text-white ${isJa ? "" : "italic"}`}>
                {t.line2}
              </span>
            </span>
          </h1>

          <div className="mt-6 flex flex-col gap-8 md:mt-8 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <p data-fade className="line-clamp-3 text-sm leading-relaxed text-white/80 day:text-white md:text-base">
                {fmt(t.hello, { name: firstName, role: settings.role })} {settings.description}
              </p>

              <div data-fade className="mt-7 flex flex-wrap items-center gap-3 font-sans">
                <a
                  href={href("/#projects")}
                  onClick={scrollTo("#projects")}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-abyss [text-shadow:none] transition-colors duration-500 hover:bg-accent"
                >
                  {t.ctaWork} <ArrowDown aria-hidden className="size-4" strokeWidth={1.8} />
                </a>
                <button
                  type="button"
                  onClick={askSea}
                  className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm text-white ring-1 ring-white/30 transition-colors duration-500 hover:bg-white/10"
                >
                  <span aria-hidden className="font-jp">
                    海
                  </span>
                  {t.ctaChat}
                </button>
              </div>
            </div>

            <div data-fade className="flex shrink-0 items-end justify-between gap-6 font-sans text-xs text-white/75 day:text-white md:flex-col md:items-end">
              <span>{fmt(t.stats, { projects: projectCount, certs: certificationCount })}</span>
              <a
                href={href("/#statement")}
                onClick={scrollTo("#statement")}
                className="hidden items-center gap-3 transition-colors hover:text-white md:flex"
              >
                <span className="text-right">
                  {t.scrollNote1}
                  <br />
                  {t.scrollNote2}
                </span>
                <span aria-hidden className="block h-10 w-px bg-white/35" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
