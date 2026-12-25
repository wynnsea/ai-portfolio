"use client";

/*
 * Laut 3D: kanvas tetap (fixed) di belakang semua halaman publik. Dipasang di SiteChrome, jadi adegannya tetap hidup
 * saat pindah halaman dan kamera berenang ke kedalaman halaman baru. Adegan three.js ada di ./ocean-scene.ts dan dimuat
 * dinamis (three.js tidak ikut bundle awal). Komponen ini mengurus loop render & hemat daya:
 * - resolusi render diturunkan dan turun lagi otomatis saat frame lambat
 * - render berhenti saat tab disembunyikan
 * - prefers-reduced-motion: waktu dibekukan, kanvas hanya digambar ulang saat scroll/ukuran/mode berubah
 * - tanpa WebGL2 / gagal dimuat: gradasi CSS (kelas `ocean-fallback`) tetap memberi suasana laut, dan
 *   <html data-ocean-off> memunculkan bulan/matahari CSS di hero sebagai pengganti
 */

import { useEffect, useRef } from "react";
import { afterAscent } from "@/components/ocean/ascent";
import { sunAt } from "@/components/ocean/dive";
import { gpuIdle, markSeaReady } from "@/components/ocean/gpu";
import { useSeaMode } from "@/components/ocean/sea-mode";
import type { OceanScene } from "@/components/ocean/ocean-scene";

export function OceanWorld({
  start,
  page,
}: {
  /** Kedalaman awal halaman (y); null = homepage, mulai di atas air */
  start: number | null;
  /** Penanda halaman aktif: berubah = kamera berenang ke halaman baru */
  page: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<OceanScene | null>(null);
  const mode = useSeaMode();
  const dayTarget = useRef(mode === "day" ? 1 : 0);
  const startRef = useRef(start);

  useEffect(() => {
    dayTarget.current = mode === "day" ? 1 : 0;
    if (sceneRef.current) sceneRef.current.dayTarget = dayTarget.current;
    window.dispatchEvent(new Event("ocean:redraw"));
  }, [mode]);

  useEffect(() => {
    startRef.current = start;
    sceneRef.current?.travelTo(start);
    window.dispatchEvent(new Event("ocean:redraw"));
  }, [start, page]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let cleanup = () => {};
    const setOff = (off: boolean) => document.documentElement.toggleAttribute("data-ocean-off", off);

    (async () => {
      const mobile = window.matchMedia("(max-width: 767px)").matches;
      // Kanvasnya selalu terisi penuh, jadi tidak perlu kanal alfa: browser tidak usah mencampurnya dengan latar
      const context = canvas.getContext("webgl2", { alpha: false, antialias: !mobile, powerPreference: "high-performance" });
      if (!context) {
        markSeaReady(false);
        return setOff(true); // fallback CSS tetap terlihat
      }

      // Tombol ganti tema (di hero) ditempel di atas bulan/matahari; DOM hanya ditulis saat posisinya berubah
      let orb: HTMLElement | null = null;
      let orbState = "";
      const placeOrb = (x: number, y: number, visible: boolean) => {
        if (!orb?.isConnected) {
          orb = document.querySelector<HTMLElement>("[data-sky-orb]");
          orbState = "";
        }
        if (!orb) return;
        const next = `${Math.round(x)},${Math.round(y)},${visible}`;
        if (next === orbState) return;
        orbState = next;
        orb.dataset.live = "1";
        orb.style.left = `${Math.round(x)}px`;
        orb.style.top = `${Math.round(y)}px`;
        orb.style.visibility = visible ? "" : "hidden";
      };

      const discard = () => {
        sceneRef.current?.dispose();
        sceneRef.current = null;
      };
      let scene: OceanScene;
      try {
        const [{ OceanScene }] = await Promise.all([import("@/components/ocean/ocean-scene"), gpuIdle(context)]);
        if (disposed) return;
        sceneRef.current = scene = new OceanScene(canvas, context, { mobile, onOrb: placeOrb }, startRef.current);
        scene.day = scene.dayTarget = dayTarget.current;
        await scene.prepare(() => disposed);
      } catch (err) {
        console.error("[ocean]", err);
        discard();
        markSeaReady(false);
        return setOff(true);
      }
      if (disposed) return discard();
      setOff(false);

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
      let raf = 0;
      let last = performance.now();
      let clock = 0;
      let slowFrames = 0;
      /** Laut dalam sudah selesai disiapkan. Sebelum itu bingkainya wajar tersendat, bukan tanda perangkatnya lambat */
      let complete = false;

      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        // Tidak pernah negatif: saat browser sibuk, waktu frame bisa lebih tua dari `last`
        const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
        last = now;
        // Kualitas adaptif: 30 frame berturut-turut > 28 ms → resolusi diturunkan sekali
        if (dt > 0.028) slowFrames += complete ? 1 : 0;
        else slowFrames = Math.max(0, slowFrames - 1);
        if (slowFrames > 30 && scene.quality > 0.4) {
          scene.quality -= 0.1;
          slowFrames = 0;
          scene.resize();
        }
        clock += dt;
        scene.frame(dt, clock);
      };

      // Reduced motion: satu momen tetap, digambar ulang hanya bila ada perubahan
      const drawStatic = () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          scene.settle();
          scene.frame(1, 12);
        });
      };

      const start = () => {
        cancelAnimationFrame(raf);
        if (reduce.matches) drawStatic();
        else {
          last = performance.now();
          raf = requestAnimationFrame(frame);
        }
      };

      const onVisibility = () => (document.hidden ? cancelAnimationFrame(raf) : start());
      const onResize = () => {
        scene.resize();
        if (reduce.matches) drawStatic();
      };
      const onPointer = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        scene.pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
        scene.pointer.ty = -((e.clientY / window.innerHeight) * 2 - 1);
      };
      const onChange = () => reduce.matches && drawStatic();
      const onSurge = (e: Event) => scene.surge((e as CustomEvent<number>).detail);
      const onLost = (e: Event) => {
        e.preventDefault();
        cancelAnimationFrame(raf);
        canvas.dataset.lost = "1";
        setOff(true);
      };
      // Tinggi halaman berubah (gambar dimuat, section dibuka) → batas scroll penyelaman ikut diperbarui
      const ro = new ResizeObserver(() => {
        scene.measure();
        onChange(); // reduced motion: gambar ulang supaya tombol bulan menempel setelah hero selesai dimuat
      });
      ro.observe(document.body);

      window.addEventListener("resize", onResize);
      window.addEventListener("pointermove", onPointer, { passive: true });
      window.addEventListener("scroll", onChange, { passive: true });
      window.addEventListener("ocean:redraw", onChange);
      window.addEventListener("ocean:surge", onSurge);
      document.addEventListener("visibilitychange", onVisibility);
      reduce.addEventListener("change", start);
      canvas.addEventListener("webglcontextlost", onLost);
      canvas.dataset.ready = "1";
      start();
      markSeaReady(true);
      // Paus & laut dalam menyusul selagi pengunjung masih di dekat permukaan. Setelah adegan pembuka ditunggu dulu sampai judul
      // hero tampil dan lumba-lumbanya kembali di bawah air, supaya layar yang tersendat sesaat tidak terlihat
      afterAscent(1800)
        .then(() => scene.finish(() => disposed))
        .then(onChange, (err) => console.error("[ocean]", err))
        .finally(() => (complete = true));

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        window.removeEventListener("resize", onResize);
        window.removeEventListener("pointermove", onPointer);
        window.removeEventListener("scroll", onChange);
        window.removeEventListener("ocean:redraw", onChange);
        window.removeEventListener("ocean:surge", onSurge);
        document.removeEventListener("visibilitychange", onVisibility);
        reduce.removeEventListener("change", start);
        canvas.removeEventListener("webglcontextlost", onLost);
        discard();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <div
      data-ocean
      data-under={start !== null || undefined}
      aria-hidden
      // Airnya makin gelap seiring habisnya cahaya matahari, sama seperti di shader
      style={start === null ? undefined : ({ "--dive": (1 - sunAt(-start)).toFixed(2) } as React.CSSProperties)}
      className="ocean-fallback pointer-events-none fixed inset-0 z-0"
    >
      <canvas ref={canvasRef} className="ocean-canvas size-full" />
    </div>
  );
}
