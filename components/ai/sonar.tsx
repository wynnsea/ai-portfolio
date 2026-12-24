"use client";

/*
 * Layar sonar Job Match. Semuanya digambar di satu kanvas supaya cincin, sapuan, titik, dan zoom memakai sudut dan
 * kamera yang sama:
 * - idle   : sapuan pelan
 * - scan   : sapuan cepat, gema biru menyala saat dilewati (SEA AI sedang membaca lowongan)
 * - reveal : tiap syarat yang cocok jadi titik merah tepat saat sapuan melewatinya → titik terakhir dikunci → kamera
 *            zoom ke titik itu sampai ia berada di pusat lingkaran skor (job-match-section.tsx)
 * - rest   : diam dan redup di belakang hasil, kanvas berhenti digambar
 * Berhenti saat tidak terlihat. Reduced motion: satu gambar diam, reveal() langsung selesai.
 */

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReduced } from "@/components/motion/use-reduced";

export type SonarHandle = {
  /** Tampilkan titik merah untuk tiap label lalu zoom. Selesai (resolve) saat hasil boleh mulai muncul. */
  reveal: (labels: string[]) => Promise<void>;
};

/** Titik tengah lingkaran skor, dihitung dari tepi isi panel (ScoreRing = size-36 di pojok kiri atas) */
export const SCORE_CENTER = 72;
const SCORE_RADIUS = 62.4;

/**
 * Posisi titik merah dari pusat (pecahan setengah lebar & tinggi panel), searah jarum jam. Jarak tegaknya minimal 0,2
 * supaya label tidak bertumpuk di layar HP.
 */
const SPOTS = [
  [0.44, -0.56],
  [0.66, -0.08],
  [0.24, 0.58],
  [-0.44, 0.38],
  [-0.74, 0.12],
  [-0.42, -0.34],
] as const;
/** Gema biru saat mencari, di sela-sela posisi titik merah. Kecocokan ke-7 dst. memakai posisi ini, tanpa label. */
const ECHOES = [
  [0.12, -0.2],
  [0.8, -0.42],
  [0.4, 0.22],
  [0.74, 0.46],
  [-0.08, 0.24],
  [-0.7, 0.64],
  [-0.28, -0.04],
  [-0.66, -0.62],
  [-0.06, -0.72],
] as const;

const RING_GAP = 58; // jarak antar cincin (px)
const ZOOM = 6;
const TRAIL = 80; // panjang ekor sapuan (derajat)
const MIN_SCAN = 1.3; // detik: jawaban yang datang terlalu cepat tetap terlihat "dicari" dulu
/** Derajat per detik */
const SPEED = { idle: 72, scan: 165, hit: 340, lock: 90, zoom: 0, rest: 0 };

type Mode = keyof typeof SPEED;
type Dot = { x: number; y: number; angle: number; named: boolean; at: number }; // at = 0: belum dilewati sapuan

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const sstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const inOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const backOut = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const TAU = Math.PI * 2;

function createSonar(canvas: HTMLCanvasElement, moving: boolean, on: { hit: (i: number) => void; lock: () => void }) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Warna diambil dari token (fillStyle mengembalikan bentuk #rrggbb apa pun penulisan aslinya)
  const css = getComputedStyle(canvas);
  const token = (name: string) => {
    ctx.fillStyle = css.getPropertyValue(name).trim() || "#ffffff";
    const n = parseInt(String(ctx.fillStyle).slice(1), 16);
    return (a: number) => `rgb(${n >> 16} ${(n >> 8) & 255} ${n & 255} / ${a})`;
  };
  const accent = token("--color-accent");
  const foam = token("--color-foam");
  const red = token("--color-buoy");

  let w = 0;
  let h = 0;
  let dpr = 1;
  let mode: Mode = "idle";
  let clock = 0;
  let since = 0; // waktu mulai fase saat ini
  let angle = 150;
  let speed = SPEED.idle;
  let scan = 0;
  let sweep = 1;
  let dim = 1;
  let lock = 0;
  let zoom = 0;
  let dots: Dot[] = [];
  // Kamera zoom. Ukurannya dibekukan saat zoom dimulai: panel yang bertambah tinggi tidak menggeser cincin
  let cam: { w: number; h: number; x: number; y: number; toX: number; toY: number } | null = null;
  let finish: (() => void) | null = null;
  let raf = 0;
  let last = 0;
  let visible = false;

  const go = (next: Mode) => {
    mode = next;
    since = clock;
  };
  const resolve = () => {
    finish?.();
    finish = null;
  };

  function step(dt: number) {
    clock += dt;
    const near = (from: number, to: number, rate: number) => from + (to - from) * Math.min(1, dt * rate);
    speed = near(speed, SPEED[mode], 5);
    scan = near(scan, mode === "scan" ? 1 : 0, 5);
    sweep = near(sweep, mode === "idle" || mode === "scan" || mode === "hit" ? 1 : 0, 7);
    dim = near(dim, mode === "rest" ? 0.35 : 1, 4);
    const before = angle;
    angle += speed * dt;

    if (mode === "hit") {
      dots.forEach((d, i) => {
        const passed = Math.floor((angle - d.angle) / 360) > Math.floor((before - d.angle) / 360);
        if (d.at || !passed) return;
        d.at = clock;
        if (!d.named) return;
        cam = { w, h, x: d.x, y: d.y, toX: cam?.toX ?? 0, toY: cam?.toY ?? 0 }; // target = titik berlabel yang terakhir ketemu
        on.hit(i);
      });
      if (dots.every((d) => d.at) && clock - Math.max(...dots.map((d) => d.at)) > 0.35) {
        go("lock");
        on.lock();
      }
    } else if (mode === "lock") {
      lock = Math.min(1, (clock - since) / 0.42);
      if (clock - since > 0.5) go("zoom");
    } else if (mode === "zoom") {
      zoom = Math.min(1, clock - since);
      if (zoom > 0.66) resolve();
      if (zoom === 1) go("rest");
    } else if (mode !== "rest" && zoom > 0) {
      // Analisis baru: kamera mundur dulu
      zoom = Math.max(0, zoom - dt / 0.6);
      if (zoom === 0) cam = null;
    }
  }

  function draw() {
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const e = inOut(zoom);
    const k = ZOOM ** e;
    const half = cam && zoom > 0 ? { x: cam.w / 2, y: cam.h / 2 } : { x: w / 2, y: h / 2 };
    const fx = half.x * (1 + (cam?.x ?? 0));
    const fy = half.y * (1 + (cam?.y ?? 0));
    const sx = lerp(fx, cam?.toX ?? fx, e);
    const sy = lerp(fy, cam?.toY ?? fy, e);
    // Posisi pecahan panel → layar, setelah kamera
    const X = (x: number) => sx + (half.x * (1 + x) - fx) * k;
    const Y = (y: number) => sy + (half.y * (1 + y) - fy) * k;
    const cx = X(0);
    const cy = Y(0);
    const far = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
    const nearest = Math.hypot(Math.max(0, -cx, cx - w), Math.max(0, -cy, cy - h));

    // Cincin jarak; saat zoom muncul cincin sela yang lebih rapat, seperti skala peta yang makin rinci
    const rings = (gap: number, alpha: number, skip = 0) => {
      ctx.strokeStyle = accent(alpha);
      ctx.lineWidth = 1;
      for (let i = Math.max(1, Math.floor(nearest / gap)); i * gap <= far; i++) {
        if (skip && i % skip === 0) continue;
        ctx.beginPath();
        ctx.arc(cx, cy, i * gap, 0, TAU);
        ctx.stroke();
      }
    };
    const line = (x1: number, y1: number, x2: number, y2: number, style: string | CanvasGradient, width = 1) => {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };
    ctx.globalAlpha = dim;
    rings(RING_GAP * k, 0.18);
    if (e > 0.02) rings((RING_GAP * k) / 4, 0.12 * e, 4);
    line(0, cy, w, cy, accent(0.12));
    line(cx, 0, cx, h, accent(0.12));

    // Sapuan: ekor memudar di belakang garis terang
    if (sweep > 0.01) {
      const lead = ((angle - 90) * Math.PI) / 180;
      ctx.globalAlpha = dim * sweep;
      if (ctx.createConicGradient) {
        const g = ctx.createConicGradient(lead - (TRAIL * Math.PI) / 180, cx, cy);
        g.addColorStop(0, accent(0));
        g.addColorStop(TRAIL / 360, accent(0.28 + 0.14 * scan));
        g.addColorStop(TRAIL / 360 + 0.0005, accent(0));
        g.addColorStop(1, accent(0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      const ex = cx + Math.cos(lead) * far;
      const ey = cy + Math.sin(lead) * far;
      const g = ctx.createLinearGradient(cx, cy, ex, ey);
      g.addColorStop(0, accent(0.75));
      g.addColorStop(1, accent(0.1));
      line(cx, cy, ex, ey, g, 1.5);
    }

    // Gema: menyala saat dilewati sapuan lalu meredup
    if (scan > 0.02) {
      for (const [x, y] of ECHOES) {
        const a = (Math.atan2(x * half.x, -y * half.y) * 180) / Math.PI;
        const glow = Math.exp(-((((angle - a) % 360) + 360) % 360) / 75) * scan;
        if (glow < 0.03) continue;
        ctx.globalAlpha = dim * glow;
        blob(X(x), Y(y), 2.4, accent, 5);
      }
    }

    // Titik merah
    for (const d of dots) {
      if (!d.at) continue;
      const age = clock - d.at;
      const isTarget = d.x === cam?.x && d.y === cam.y;
      const shown = isTarget ? 1 - sstep(0.78, 1, zoom) : 1 - lock;
      if (shown <= 0) continue;
      const r = Math.max(0, (d.named ? 5.5 : 3.6) * backOut(Math.min(1, age / 0.45)) * (isTarget ? 1 + 1.3 * e : 1));
      // Denyut melebar dari titik
      const p = (age % 1.5) / 1.5;
      ctx.globalAlpha = shown * (1 - p) * (isTarget ? 1 - lock : 1) * 0.8;
      ctx.strokeStyle = red(1);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(X(d.x), Y(d.y), r + 32 * p, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = shown;
      blob(X(d.x), Y(d.y), r, red, 5);
      ctx.fillStyle = foam(0.85);
      ctx.beginPath();
      ctx.arc(X(d.x) - r * 0.3, Y(d.y) - r * 0.35, r * 0.26, 0, TAU);
      ctx.fill();
    }

    // Bidikan: empat busur mengunci titik target, lalu ikut membesar sampai pas dengan lingkaran skor
    if (cam && lock > 0 && zoom < 1) {
      const o = 1 - (1 - lock) ** 3;
      const r = zoom > 0 ? lerp(17, SCORE_RADIUS, e) : lerp(56, 17, o);
      ctx.globalAlpha = 0.25 * lock * (1 - e);
      line(0, sy, w, sy, foam(1));
      line(sx, 0, sx, h, foam(1));
      ctx.globalAlpha = lock * (1 - sstep(0.85, 1, zoom));
      ctx.strokeStyle = foam(0.95);
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4 + (1 - o) * 1.6 + e * 0.8;
        ctx.beginPath();
        ctx.arc(sx, sy, r, a - 0.5, a + 0.5);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  /** Titik bercahaya: pendar lembut + inti padat */
  function blob(x: number, y: number, r: number, color: (a: number) => string, spread: number) {
    if (!ctx || r <= 0) return;
    const g = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * spread);
    g.addColorStop(0, color(0.55));
    g.addColorStop(1, color(0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * spread, 0, TAU);
    ctx.fill();
    ctx.fillStyle = color(1);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    step(Math.min(0.05, (now - last) / 1000));
    last = now;
    draw();
    if (mode === "rest" && dim < 0.36 && sweep < 0.02) stop(); // tidak ada lagi yang bergerak
  };
  const start = () => {
    if (raf || !visible || !moving) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  };
  /** Lewati sisa animasi: panel tidak terlihat, tab disembunyikan, atau tanpa gerak */
  const skip = () => {
    if (mode === "hit" || mode === "lock" || mode === "zoom") {
      dots = [];
      lock = 0;
      zoom = cam?.toX ? 1 : 0;
      go("rest");
    }
    on.lock();
    resolve();
  };

  return {
    resize(width: number, height: number) {
      w = width;
      h = height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      draw();
    },
    setVisible(v: boolean) {
      visible = v;
      if (v) start();
      else {
        stop();
        if (finish) skip();
      }
    },
    setMode(next: "idle" | "scan" | "rest") {
      if (next === "rest" && mode === "zoom") return; // zoom diselesaikan dulu
      if (next === mode) return;
      if (next === "scan") {
        dots = [];
        lock = 0;
      }
      go(next);
      if (!moving) {
        dim = next === "rest" ? 0.35 : 1;
        sweep = next === "rest" ? 0 : 1;
        draw();
      }
      start();
    },
    reveal(count: number, focus: number) {
      return new Promise<void>((done) => {
        finish = done;
        if (!moving || !visible || document.hidden || !count) return skip();
        const wait = Math.max(0, MIN_SCAN - (clock - since)) * 1000;
        setTimeout(() => {
          if (mode !== "scan") return resolve();
          dots = [...SPOTS, ...ECHOES].slice(0, count).map(([x, y], i) => ({
            x,
            y,
            at: 0,
            named: i < SPOTS.length,
            angle: (Math.atan2(x * w, -y * h) * 180) / Math.PI,
          }));
          cam = { w, h, x: 0, y: 0, toX: focus, toY: focus };
          go("hit");
          start();
        }, wait);
        // Pengaman: tab disembunyikan di tengah animasi (requestAnimationFrame berhenti, timer tetap jalan)
        setTimeout(() => finish === done && skip(), wait + 6000);
      });
    },
    destroy() {
      stop();
      finish = null;
    },
  };
}

export function Sonar({ state, ref }: { state: "idle" | "scan" | "rest"; ref?: Ref<SonarHandle> }) {
  const reduced = useReduced();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<ReturnType<typeof createSonar>>(null);
  const textsRef = useRef<string[]>([]);
  const [shown, setShown] = useState<{ spot: number; text: string }[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = createSonar(canvas, !reduced, {
      hit: (spot) => setShown((list) => [...list, { spot, text: textsRef.current[spot] }]),
      lock: () => setShown([]),
    });
    if (!engine) return;
    engineRef.current = engine;
    const ro = new ResizeObserver(([entry]) => engine.resize(entry.contentRect.width, entry.contentRect.height));
    const io = new IntersectionObserver(([entry]) => engine.setVisible(entry.isIntersecting));
    ro.observe(canvas);
    io.observe(canvas);
    return () => {
      ro.disconnect();
      io.disconnect();
      engine.destroy();
      engineRef.current = null;
    };
  }, [reduced]);

  useEffect(() => {
    engineRef.current?.setMode(state);
  }, [state, reduced]);

  useImperativeHandle(ref, () => ({
    reveal: (labels) => {
      const canvas = canvasRef.current;
      const panel = canvas?.parentElement?.parentElement;
      if (!engineRef.current || !panel) return Promise.resolve();
      textsRef.current = labels;
      return engineRef.current.reveal(labels.length, parseFloat(getComputedStyle(panel).paddingLeft) + SCORE_CENTER);
    },
  }));

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
      {/* Nama syarat di samping titiknya, ke arah tengah panel supaya tidak keluar layar */}
      <AnimatePresence>
        {shown.map(({ spot, text }) => {
          const [x, y] = SPOTS[spot];
          return (
            <motion.div
              key={spot}
              initial={{ opacity: 0, x: x > 0 ? 10 : -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              style={{ left: `${50 + x * 50}%`, top: `${50 + y * 50}%` }}
              className="absolute"
            >
              <span
                className={`absolute top-0 block max-w-36 -translate-y-1/2 truncate rounded-full bg-abyss/80 px-2.5 py-1 font-sans text-[11px] font-medium text-foam ring-1 ring-foam/15 sm:max-w-48 ${
                  x > 0 ? "right-4" : "left-4"
                }`}
              >
                {text}
              </span>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
