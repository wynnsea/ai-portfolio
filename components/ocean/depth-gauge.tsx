"use client";

/*
 * Pengukur kedalaman di sisi kiri (desktop): angka meter, nama zona laut, dan penanda di jalur vertikal.
 * Nilainya dihitung dengan diveState() yang sama dengan adegan 3D, jadi angka selalu cocok dengan apa yang terlihat.
 * Diperbarui langsung ke DOM (tanpa re-render React) sekali per frame saat scroll.
 */

import { useEffect, useRef } from "react";
import { diveState, MAX_METERS, zoneFor, type Zone } from "@/components/ocean/dive";
import { useI18n } from "@/components/providers/i18n-provider";

// Batas zona (meter) → posisi di jalur (kebalikan rumus meter di dive.ts)
const toTrack = (m: number) => Math.pow(Math.max(0, m - 12) / (MAX_METERS - 12), 1 / 1.6);
const MARKS = [200, 1000, 4000];

export function DepthGauge({ start }: { start: number | null }) {
  const { t, lang } = useI18n();
  const rootRef = useRef<HTMLDivElement>(null);
  const meterRef = useRef<HTMLSpanElement>(null);
  const zoneRef = useRef<HTMLSpanElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const zones = t.dive.zones;

  useEffect(() => {
    let raf = 0;
    let lastZone: Zone | null = null;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const st = diveState(window.scrollY, window.innerHeight, max, start);
      const root = rootRef.current;
      if (!root) return;
      root.style.opacity = String(Math.min(1, Math.max(0, (st.hero - 0.5) * 2.5)));
      if (meterRef.current) meterRef.current.textContent = Math.round(st.meters).toLocaleString(lang);
      const z = zoneFor(st.meters);
      if (z !== lastZone && zoneRef.current) {
        zoneRef.current.textContent = zones[z];
        lastZone = z;
      }
      dotRef.current?.style.setProperty("top", `${st.depth * 100}%`);
      fillRef.current?.style.setProperty("transform", `scaleY(${st.depth})`);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    // Tinggi halaman berubah (isi selesai dimuat, pindah halaman): kedalaman dihitung ulang
    const ro = new ResizeObserver(onScroll);
    ro.observe(document.body);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [zones, start, lang]);

  return (
    <div
      ref={rootRef}
      aria-hidden
      className="pointer-events-none fixed left-7 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center gap-4 font-sans text-white opacity-0 transition-opacity duration-500 lg:flex"
    >
      <span className="text-[10px] uppercase tracking-[0.3em] text-white/70 [writing-mode:vertical-rl]">{t.dive.label}</span>
      <span className="relative h-[38vh] w-px bg-white/15">
        <span ref={fillRef} className="absolute inset-0 origin-top scale-y-0 bg-gradient-to-b from-accent/70 to-accent/20" />
        {MARKS.map((m) => (
          <span key={m} className="absolute -left-1 h-px w-2.5 bg-white/35" style={{ top: `${toTrack(m) * 100}%` }} />
        ))}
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
        <span ref={zoneRef} className="max-w-16 text-center text-[9px] uppercase leading-tight tracking-[0.18em] text-accent/80" />
      </span>
    </div>
  );
}
