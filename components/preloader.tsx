"use client";

/*
 * Preloader homepage: naik dari dasar Palung Mariana ke permukaan.
 * - Selama laut 3D disiapkan layarnya gelap: salju laut melayang di sorot lampu selam, dan angka kedalamannya berkurang mengikuti
 *   kemajuan memuat
 * - Begitu lautnya siap, gelapnya memudar dan kamera laut yang asli (ascent.ts) naik ke cahaya, menembus permukaan, lalu tiba di
 *   hero. Angkanya tenggelam di tempat judul hero kemudian muncul
 * - Klik, gulir, atau tombol lanjut (Esc, Enter, spasi, panah bawah) = langsung ke hero
 * - Tanpa laut 3D (WebGL tidak ada, atau belum siap saat pengunjung sudah tidak menunggu) layar gelapnya memudar ke hero
 * Siapa yang melihatnya & kapan: intro-provider.tsx.
 */

import { useEffect, useRef, type CSSProperties } from "react";
import { useI18n } from "@/components/providers/i18n-provider";
import { Climb, ascent } from "@/components/ocean/ascent";
import { AIR_Y, MAX_METERS, metersAt, zoneFor } from "@/components/ocean/dive";
import { seaReady } from "@/components/ocean/gpu";

/** Paling lama menunggu laut 3D, dihitung sejak halamannya dibuka (detik) */
const PATIENCE = 6.5;
/** Halaman yang baru hidup setelah sekian detik berarti koneksinya lambat: laut 3D-nya masih lama, jadi tidak usah ditunggu */
const SLOW_START = 3;
/** Ketinggian (y) saat angkanya mulai tenggelam, dan saat hero mulai masuk */
const SINK_Y = -4.5;
const ARRIVE_Y = -2.2;
/** Kotak angkanya selalu lima, jadi tidak ada yang bergeser saat angkanya mengecil */
const CELLS = 5;

/**
 * Salju laut, dari yang jauh ke yang dekat: ukuran ubin (px), laju ikut kamera (px per satuan y), lama jatuh sendiri sejauh satu
 * ubin (detik). Jatuhnya sendiri lewat CSS, jadi layarnya sudah hidup sebelum JavaScript siap
 */
const SNOW = [
  { tile: 340, drift: 6, fall: 48, opacity: 0.75 },
  { tile: 540, drift: 13, fall: 41, opacity: 0.85 },
  { tile: 1180, drift: 30, fall: 45, opacity: 0.8 },
];

const SKIP_KEYS = ["Escape", "Enter", " ", "ArrowDown", "PageDown"];

const digitsOf = (meters: number) => String(meters).padStart(CELLS, "0");

export function Preloader({ onArrive, onOver }: { onArrive: () => void; onOver: () => void }) {
  const { t, lang } = useI18n();
  const rootRef = useRef<HTMLDivElement>(null);
  const snowRef = useRef<HTMLDivElement>(null);
  const zoneRef = useRef<HTMLParagraphElement>(null);
  const numberRef = useRef<HTMLParagraphElement>(null);
  const skipRef = useRef(() => {});
  const zones = t.dive.zones;
  const separator = (1000).toLocaleString(lang)[1];

  useEffect(() => {
    const root = rootRef.current;
    const flakes = [...(snowRef.current?.children ?? [])] as HTMLElement[];
    const cells = [...(numberRef.current?.querySelectorAll<HTMLElement>("[data-cell]") ?? [])];
    if (!root) return;
    const climb = new Climb();
    ascent.y = climb.y;
    /** Laut 3D: null = belum tahu, true = tampil, false = tidak bisa dipakai */
    let live: boolean | null = null;
    seaReady.then((ok) => (live = ok));

    let raf = 0;
    let timer = 0;
    const born = performance.now();
    let last = born;
    // Tab yang dibuka di belakang tidak ikut menghitung: bingkai baru berjalan saat layarnya dilihat
    let waited = born / 1000;
    let hurry = born > SLOW_START * 1000 ? 2 : 1;
    let arrived = false;
    let faded = false;
    let shown = digitsOf(MAX_METERS);
    let zone = "";
    const fallen = SNOW.map(() => 0);

    /** Hero masuk. Mulai sekarang klik tembus ke tombol-tombolnya, meski kameranya masih naik */
    const arrive = () => {
      if (arrived) return;
      arrived = true;
      root.dataset.open = "";
      onArrive();
    };

    /** Tidak menunggu laut 3D: angkanya tenggelam dulu, baru gelapnya memudar, jadi tidak menumpuk dengan teks hero */
    const fade = () => {
      faded = true;
      ascent.y = null;
      root.dataset.stage = "fade";
      timer = window.setTimeout(() => {
        arrive();
        timer = window.setTimeout(onOver, 650);
      }, 220);
    };

    const draw = (y: number, speed: number, dt: number) => {
      const meters = Math.round(metersAt(y));
      const digits = digitsOf(meters);
      const lead = CELLS - String(meters).length;
      cells.forEach((cell, i) => {
        if (digits[i] !== shown[i]) cell.firstChild!.nodeValue = digits[i];
        cell.toggleAttribute("data-lead", i < lead);
      });
      shown = digits;
      const next = zones[zoneFor(meters)];
      if (next !== zone) zoneRef.current!.firstChild!.nodeValue = zone = next;
      if (root.dataset.stage === "light" || root.dataset.stage === "sunk") return;
      // Makin laju, serpihannya memanjang jadi goresan yang lebih redup, seperti gambar yang kabur karena gerak
      const stretch = 1 + speed * 0.05;
      flakes.forEach((el, i) => {
        const { tile, drift, opacity } = SNOW[i];
        fallen[i] = (fallen[i] + (drift * speed * dt) / stretch) % tile;
        el.style.transform = `scaleY(${stretch.toFixed(3)}) translate3d(0, ${fallen[i].toFixed(1)}px, 0)`;
        el.style.opacity = (opacity / Math.sqrt(stretch)).toFixed(2);
      });
    };

    const frame = (now: number) => {
      const gap = Math.max(0, now - last) / 1000;
      last = now;
      waited += Math.min(gap, 1);
      const impatient = hurry > 1;
      if (!faded && !live && (live === false || impatient || waited > PATIENCE)) fade();

      const dt = Math.min(gap, 0.05);
      const from = climb.y;
      const y = climb.step(dt, live === true || faded, hurry);
      draw(y, dt > 0 ? (y - from) / dt : 0, dt);
      if (!faded) {
        ascent.y = y;
        if (live && (impatient || y > SINK_Y)) root.dataset.stage = "sunk";
        else if (live && y > -60) root.dataset.stage = "light";
        if (live && (impatient || y > ARRIVE_Y)) arrive();
        if (y > AIR_Y - 0.004) {
          ascent.y = null;
          return onOver();
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const skip = (skipRef.current = () => (hurry = 2.4));
    const onKey = (e: KeyboardEvent) => SKIP_KEYS.includes(e.key) && skip();
    // Gulir yang tersisa dari halaman sebelumnya tidak dihitung
    const onScroll = () => performance.now() - born > 600 && skip();
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", onScroll, { passive: true });
    window.addEventListener("touchmove", onScroll, { passive: true });
    return () => {
      ascent.y = null;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", onScroll);
      window.removeEventListener("touchmove", onScroll);
    };
  }, [onArrive, onOver, zones]);

  const [first, second, ...rest] = digitsOf(MAX_METERS);
  const digit = (d: string, i: number) => (
    <span key={i} data-cell className="inline-block w-[0.46em] text-center transition-opacity duration-300 data-[lead]:opacity-15">
      {d}
    </span>
  );

  return (
    <div
      ref={rootRef}
      data-preloader
      data-stage="dark"
      role="status"
      aria-label={t.common.loading}
      onClick={() => skipRef.current()}
      className="group/naik fixed inset-0 z-[100] cursor-link overflow-hidden text-white transition-opacity delay-200 duration-[600ms] data-[open]:pointer-events-none data-[stage=fade]:opacity-0"
    >
      {/* Tanpa JavaScript tidak ada yang bisa membukanya */}
      <noscript>
        <style>{"[data-preloader]{display:none}"}</style>
      </noscript>

      {/* Gelapnya palung: air di sorot lampu selam, salju laut, lalu tepi sorotnya yang meredup */}
      <div
        aria-hidden
        className="abyss-water absolute inset-0 transition-opacity duration-500 ease-in-out group-data-[stage=light]/naik:opacity-0 group-data-[stage=sunk]/naik:opacity-0"
      >
        <div ref={snowRef} className="abyss-snow absolute inset-0">
          {SNOW.map(({ tile, fall, opacity }) => (
            <span key={tile} style={{ "--tile": `${tile}px`, animationDuration: `${fall}s`, opacity } as CSSProperties} />
          ))}
        </div>
        <span className="absolute inset-0 bg-[radial-gradient(ellipse_78%_88%_at_60%_44%,transparent_22%,rgb(5_13_22/0.86))]" />
      </div>

      {/* Kedalaman, di tempat judul hero nanti muncul */}
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 transition-[translate,opacity] duration-500 ease-in will-change-transform [text-shadow:0_2px_30px_rgb(3_14_26/0.55)] group-data-[stage=fade]/naik:translate-y-[18%] group-data-[stage=fade]/naik:opacity-0 group-data-[stage=fade]/naik:duration-300 group-data-[stage=sunk]/naik:translate-y-[26%] group-data-[stage=sunk]/naik:opacity-0"
      >
        <div className="mx-auto max-w-7xl px-6 pb-12 md:pb-16 lg:pl-24">
          <p ref={zoneRef} className="mb-5 font-sans text-xs uppercase tracking-[0.3em] text-white/85 md:mb-7">
            {zones.trench}
          </p>
          <p ref={numberRef} className="-ml-[0.03em] flex items-baseline whitespace-nowrap font-display text-[length:min(31vw,17rem,52svh)] leading-[0.74]">
            {digit(first, 0)}
            {digit(second, 1)}
            <span className="inline-block w-[0.2em] text-center">{separator}</span>
            {rest.map((d, i) => digit(d, i + 2))}
            <span className="ml-[0.4em] text-[0.24em] text-white/75">m</span>
          </p>
        </div>
      </div>

      {/* Melewatinya cukup dengan klik di mana saja; tombol ini untuk papan ketik & pembaca layar */}
      <button
        type="button"
        className="sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:right-6 focus-visible:top-6 focus-visible:rounded-full focus-visible:px-4 focus-visible:py-2 focus-visible:font-sans focus-visible:text-sm focus-visible:ring-1 focus-visible:ring-white/40"
      >
        {t.common.skip}
      </button>
    </div>
  );
}
