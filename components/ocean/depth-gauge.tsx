"use client";

/*
 * Pengukur kedalaman di sisi kiri (desktop): angka meter, nama zona laut, dan penanda di jalur vertikal.
 * Nilainya dihitung dengan diveState() yang sama dengan adegan 3D, jadi angka selalu cocok dengan apa yang terlihat.
 * - Jalurnya selalu penuh dari awal sampai akhir halaman: di homepage sampai dasar Palung Mariana, di halaman lain sampai
 *   dasar lautnya sendiri. Garis kecilnya = batas zona yang dilewati halaman itu
 * - Saat pindah halaman angkanya ikut berenang bersama kamera, bukan meloncat
 * - Diperbarui langsung ke DOM (tanpa re-render React) saat scroll, dan hanya lewat transform & opacity
 */

import { useEffect, useRef } from "react";
import { TRAVEL, ZONE_MARKS, diveRange, diveState, heightAt, mixDive, smooth, zoneFor, type DiveState, type Zone } from "@/components/ocean/dive";
import { useI18n } from "@/components/providers/i18n-provider";
import { scrollTop } from "@/lib/scroll";

/** Panjang jalur (vh) */
const TRACK = 38;

/**
 * Mengganti isi simpul teksnya, bukan `textContent`: mengosongkan elemen membuat browser memeriksa ulang semua aturan
 * `body:has(...)` di globals.css dan menghitung ulang gaya ratusan elemen, padahal angka ini berubah hampir tiap bingkai.
 */
const write = (el: HTMLElement | null, text: string) => {
  if (el?.firstChild) el.firstChild.nodeValue = text;
};

export function DepthGauge({
  start,
  page,
}: {
  /** Kedalaman awal halaman (y); null = homepage, mulai di atas air */
  start: number | null;
  /** Penanda halaman aktif */
  page: string;
}) {
  const { t, lang } = useI18n();
  const rootRef = useRef<HTMLDivElement>(null);
  const meterRef = useRef<HTMLSpanElement>(null);
  const zoneRef = useRef<HTMLSpanElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const marksRef = useRef<HTMLSpanElement>(null);
  /** Yang sedang tampil: titik berangkat saat pindah halaman */
  const shown = useRef<DiveState | null>(null);
  const zones = t.dive.zones;

  useEffect(() => {
    let lastZone: Zone | null = null;
    let lastMeters = -1;
    let max = 1;
    let raf = 0;
    const from = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? null : shown.current;
    const left = performance.now();
    const update = () => {
      const goal = diveState(scrollTop(), window.innerHeight, max, start);
      const way = from ? Math.min(1, (performance.now() - left) / 1000 / TRAVEL) : 1;
      const st = (shown.current = from && way < 1 ? mixDive(from, goal, smooth(way)) : goal);
      const root = rootRef.current;
      if (!root) return;
      root.style.opacity = String(Math.min(1, Math.max(0, (st.hero - 0.5) * 2.5)));
      const meters = Math.round(st.meters);
      if (meters !== lastMeters) write(meterRef.current, (lastMeters = meters).toLocaleString(lang));
      const z = zoneFor(st.meters);
      if (z !== lastZone) write(zoneRef.current, zones[(lastZone = z)]);
      dotRef.current?.style.setProperty("transform", `translateY(${st.run * TRACK}vh)`);
      fillRef.current?.style.setProperty("transform", `scaleY(${st.run})`);
      if (way < 1) {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(update);
      }
    };
    // Tinggi halaman hanya diukur saat berubah (isi selesai dimuat, pindah halaman, ukuran layar), bukan tiap gulir
    const measure = () => {
      max = document.documentElement.scrollHeight - window.innerHeight;
      const [top, end] = diveRange(window.innerHeight, max, start);
      ZONE_MARKS.forEach((m, i) => {
        const at = (top - heightAt(m)) / Math.max(1e-3, top - end);
        const mark = marksRef.current?.children[i] as HTMLElement | undefined;
        mark?.style.setProperty("transform", `translateY(${Math.min(1, Math.max(0, at)) * TRACK}vh)`);
        mark?.style.setProperty("opacity", at > 0.03 && at < 0.97 ? "1" : "0");
      });
      update();
    };
    measure();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", measure);
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", measure);
    };
  }, [zones, start, page, lang]);

  return (
    <div
      ref={rootRef}
      aria-hidden
      className="pointer-events-none fixed left-7 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center gap-4 font-sans text-white opacity-0 transition-opacity duration-500 lg:flex"
    >
      <span className="text-[10px] uppercase tracking-[0.3em] text-white/70 [writing-mode:vertical-rl]">{t.dive.label}</span>
      <span className="relative w-px bg-white/15" style={{ height: `${TRACK}vh` }}>
        <span ref={fillRef} className="absolute inset-0 origin-top scale-y-0 bg-gradient-to-b from-accent/70 to-accent/20" />
        <span ref={marksRef}>
          {ZONE_MARKS.map((m) => (
            <span
              key={m}
              className="absolute -left-1 top-0 h-px w-2.5 bg-white/35 opacity-0 transition-[transform,opacity] duration-1000 ease-expo"
            />
          ))}
        </span>
        {/* Titik tengahnya diatur kelas translate; `transform` dari skrip hanya menggesernya turun */}
        <span ref={dotRef} className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2">
          <span className="absolute -inset-2 animate-ping rounded-full bg-accent/30" />
          <span className="relative block size-2 rounded-full bg-accent shadow-[0_0_12px_rgba(167,216,242,0.9)]" />
        </span>
      </span>
      <span className="flex flex-col items-center gap-1">
        <span className="tabular-nums text-sm text-white">
          <span ref={meterRef}>0</span>
          <span className="ml-0.5 text-[10px] text-white/75">m</span>
        </span>
        <span ref={zoneRef} className="max-w-16 text-center text-[9px] uppercase leading-tight tracking-[0.18em] text-accent/80">
          {zones.surface}
        </span>
      </span>
    </div>
  );
}
