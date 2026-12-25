"use client";

/*
 * Ubur-ubur SEA AI: berenang bebas di atas halaman, diklik = jendela chat terbuka.
 * - Arah renangnya diatur roam.ts, bentuknya digambar jelly-view.ts (three.js, dimuat belakangan)
 * - Kursor digerakkan mendekat: ia diam supaya mudah diklik. Kalau ia menutupi tombol kecil, kliknya diteruskan ke tombol itu
 *   dan ia menyingkir
 * - Chat terbuka: ia berenang masuk ke kepala jendela chat (`slot`) dan jadi avatarnya; chat ditutup: ia keluar lagi.
 *   Berangkatnya pelan dan makin jauh makin lama, jadi tidak pernah terlihat terburu-buru
 * - Homepage: ia tidak pernah naik ke hero, karena di sana udara. Saat halaman digulir naik ia tertahan di bawah
 *   permukaan air lalu tertinggal di bawah layar bersama halaman; saat digulir turun ia sudah menunggu di sana
 * - Sengaja tanpa label, bingkai, atau balon: ubur-uburnya sendiri adalah tombolnya
 * - Reduced motion: diam di kanan bawah. Tanpa WebGL: gambar SVG (sea-jelly.tsx) dengan gerak yang sama
 */

import { useEffect, useEffectEvent, useRef, useState, type RefObject } from "react";
import type { JellyView } from "@/components/ocean/jelly-view";
import { SURFACE_AT } from "@/components/ocean/dive";
import { afterAscent } from "@/components/ocean/ascent";
import { gpuIdle, seaReady, wait } from "@/components/ocean/gpu";
import { Roamer, Scout, clutterAt, controlAt, type Bounds } from "@/components/ocean/roam";
import { SeaJelly } from "@/components/ocean/sea-jelly";
import { scrollTop } from "@/lib/scroll";

/** Jari-jari lonceng di layar (px) */
const SIZE = { phone: 27, desktop: 35 };
/** Jari-jari lonceng saat jadi avatar di kepala jendela chat */
const AVATAR = 12;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const toward = (v: number, goal: number, step: number) => (v < goal ? Math.min(goal, v + step) : Math.max(goal, v - step));
const easeInOut = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2);
/** Perjalanan ke kepala jendela chat: berangkat sangat pelan (ease-in panjang), lalu berlabuh dengan lembut */
const glide = (t: number) => {
  const u = t ** 1.35;
  return u * u * (3 - 2 * u);
};

export function FreeJelly({
  away,
  surface,
  docked,
  busy,
  label,
  onOpen,
  buttonRef,
  slot,
}: {
  /** Intro masih tampil: belum muncul */
  away: boolean;
  /** Homepage: bagian atas halaman (hero) ada di atas permukaan air */
  surface: boolean;
  /** Jendela chat terbuka */
  docked: boolean;
  /** SEA AI sedang menyusun jawaban: denyutnya lebih cepat dan terang */
  busy: boolean;
  label: string;
  onOpen: (at: { x: number; y: number }) => void;
  buttonRef: RefObject<HTMLButtonElement | null>;
  /** Tempat kosong untuk ubur-ubur di kepala jendela chat */
  slot: RefObject<HTMLElement | null>;
}) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const svgRef = useRef<HTMLDivElement>(null);
  const at = useRef({ x: 0, y: 0 });
  const wake = useRef<() => void>(() => {});
  const [flat, setFlat] = useState(false);
  /** Seluruhnya di bawah layar (pengunjung sedang di hero) */
  const [sunk, setSunk] = useState(false);
  const props = useEffectEvent(() => ({ away, surface, docked, busy }));

  useEffect(() => {
    const body = bodyRef.current;
    const button = buttonRef.current;
    const canvas = canvasRef.current;
    if (!body || !button || !canvas) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia("(max-width: 767px)").matches;
    const r = phone ? SIZE.phone : SIZE.desktop;
    body.style.setProperty("--r", `${r}px`);

    const roam = new Roamer(r);
    const scout = new Scout();
    let view: JellyView | null = null;
    let loading = false;
    let ready = false;
    let dead = false;
    let raf = 0;
    let last = 0;
    let t = Math.random() * 50;
    let wokeAt = 0;

    let screen = { w: 0, h: 0 };
    let bounds: Bounds = { left: 0, top: 0, right: 0, bottom: 0 };
    /** Bagian `bounds` yang benar-benar air pada posisi gulir sekarang */
    let room = bounds;
    const measure = () => {
      screen = { w: document.documentElement.clientWidth, h: window.innerHeight };
      // Atas: di bawah navbar. Bawah: ekornya masih kelihatan
      bounds = { left: r + 14, right: screen.w - r - 14, top: r + 92, bottom: screen.h - r * 2.4 - 18 };
      view?.resize();
    };

    // Keadaan yang dihaluskan antar frame
    let born = false;
    let seen = false;
    let below = false;
    let inside = false;
    let sink = 0;
    let show = 0;
    let dock = 0;
    let calm = 0;
    let excite = 0;
    let kick = 0;
    let tilt = 0;
    let shown = { x: 0, y: 0 };
    let berth = { x: 0, y: 0 };

    // Istirahat & pencarian tempat berikutnya
    let pause = 4;
    let leg = 0;
    let lookAt = 0;
    let through = false;
    let clutter = 0;
    let scrollY = scrollTop();
    let scrolledAt = -1;

    const pointer = { x: -1e4, y: -1e4, at: -10 };
    let pressed = false;
    let keyboard = false;

    const frame = (now: number) => {
      raf = 0;
      const still = reduce.matches;
      // Tidak pernah negatif: saat browser sibuk, waktu frame bisa lebih tua dari `last`
      const dt = still ? 0 : clamp((now - last) / 1000, 0, 0.05);
      last = now;
      t = still ? 12 : t + dt;
      const p = props();

      const moved = scrollTop() - scrollY;
      scrollY += moved;
      // Titik tertinggi yang boleh ia tempati di layar ini. Di homepage: tepat di bawah permukaan air, yang naik-turun
      // bersama halaman
      const roof = p.surface ? screen.h * (1 + SURFACE_AT) - scrollY + r : -Infinity;
      room = { ...bounds, top: Math.max(bounds.top, roof), bottom: Math.max(bounds.bottom, roof) };

      if (!born && (!p.away || p.docked)) {
        born = true;
        if (roof > bounds.bottom) {
          // Homepage dibuka di hero: ia sudah menunggu di bawah permukaan
          roam.place(bounds.right - r * 0.6, roof);
          inside = true;
        } else {
          // Berenang masuk dari tepi kanan
          roam.place(screen.w + r * 2.5, Math.max(bounds.bottom - r * 3, roof));
          roam.goTo(bounds.right - r * 0.6, Math.max(bounds.bottom - r * 1.5, roof));
        }
        shown = { x: roam.x, y: roam.y };
      }
      show = still ? (born ? 1 : 0) : toward(show, born ? 1 : 0, dt / 0.6);
      const box = p.docked || dock > 0 ? slot.current?.getBoundingClientRect() : undefined;
      if (box?.width) berth = { x: box.left + box.width / 2, y: box.top + box.height * 0.32 };
      // Lama perjalanan ke kepala jendela chat (detik): makin jauh makin lama, jadi lajunya selalu santai
      const trip = clamp(1.2 + Math.hypot(berth.x - roam.x, berth.y - roam.y) / (r * 22), 1.6, 2.8);
      dock = still ? (p.docked ? 1 : 0) : toward(dock, p.docked ? 1 : 0, dt / (p.docked ? trip : trip * 0.75));

      if (moved) {
        scrolledAt = t;
        scout.reset(); // isi layar berubah: tempat yang tadi kosong mungkin sudah terisi
        if (!still && dock === 0) {
          // Digulir naik: terdorong permukaan. Digulir turun: masih menunggu di bawah layar. Dua-duanya berarti ia diam di
          // air dan halamannya yang bergerak. Selain itu ia hanya terbawa sedikit
          const jumped = Math.abs(moved) > screen.h;
          const ride = jumped ? 0 : moved < 0 ? clamp(roof - roam.y, 0, -moved) : -clamp(roam.y - bounds.bottom, 0, moved);
          if (ride) view?.carry(ride);
          roam.drift(ride || clamp(-moved * 0.1, -r * 0.5, r * 0.5));
          if (jumped) roam.y = Math.min(roam.y, screen.h + r * 1.5);
        }
      }
      roam.target.x = clamp(roam.target.x, room.left, room.right);
      roam.target.y = clamp(roam.target.y, room.top, room.bottom);

      if (still) roam.place(bounds.right, Math.max(bounds.bottom - r, roof));
      else if (dock === 0) {
        // Kursor yang sekadar terparkir tidak menahannya, jadi ia tidak tersangkut di bawah kursor
        const near = t - pointer.at < 1.8 && Math.hypot(pointer.x - roam.x, pointer.y - roam.y - r * 0.5) < r * 2.3;
        // Mencari tahu apa yang ada di bawahnya memaksa browser menghitung tata letak: tidak dilakukan selama halaman digulir
        const calmPage = t - scrolledAt > 0.4;
        if (calmPage && t > lookAt) {
          lookAt = t + 0.2;
          through = controlAt(near ? pointer.x : roam.x, near ? pointer.y : roam.y, r, body);
          clutter = clutterAt(roam.x, roam.y, r, body);
        }
        // Jauh di luar layar (baru datang, atau jendela diperkecil): berenang masuk dulu, belum bisa ditahan
        if (roam.y > room.bottom + r || roam.x > room.right + r) inside = false;
        const held = inside && (pressed || keyboard || (near && !through));
        calm += ((held ? 1 : 0) - calm) * (1 - Math.exp(-dt * 7));

        // Sambil beristirahat ia mencari tempat berikutnya. Kalau ternyata menutupi tulisan atau tombol dan ada tempat
        // yang jauh lebih kosong, ia pindah lebih cepat
        leg += dt;
        const resting = roam.rested > 0 || leg > 14;
        if (born && resting && !held && calmPage && room.bottom - room.top > r) {
          if (scout.tries < 24) scout.look(roam, room, r, body);
          const covers = clutter - scout.best.clutter >= 4;
          if (scout.tries >= 12 && (covers || through || roam.rested > pause || leg > 14 + pause)) {
            roam.goTo(scout.best.x, scout.best.y);
            pause = (phone ? 4 : 2.5) + Math.random() * 3;
            leg = 0;
            scout.reset();
          }
        }
        roam.step(dt, t, calm, inside ? (through ? 1.5 : 1) : 1.9);
        inside ||= roam.x < room.right && roam.y < room.bottom;
        // Permukaannya mendadak jauh di bawah (pindah ke homepage dari halaman lain): ia menyelam keluar layar
        sink = roam.y < roof - r ? Math.min(sink + dt * r * 60, r * 40) : 0;
        if (sink) roam.y = Math.min(roof, roam.y + sink * dt);
        else if (inside) roam.keepInside(room);
        excite += ((near && !through ? 1 : 0) - excite) * (1 - Math.exp(-dt * 6));
      } else {
        roam.phase += dt * (dock < 1 ? 1 : p.busy ? 0.95 : 0.36);
        calm = 0;
        if (dock === 1) roam.place(roam.x, clamp(roam.y, room.top, room.bottom));
        else roam.coast(dt);
        excite += ((p.busy ? 0.9 : 0) - excite) * (1 - Math.exp(-dt * 4));
      }
      if (kick > 0) {
        roam.phase += dt * kick * 1.6;
        kick = Math.max(0, kick - dt * 1.8);
      }

      // Di antara laut lepas (0) dan kepala jendela chat (1). Jalurnya melengkung: condong ke arah tujuan dulu, lalu naik ke
      // tempatnya dari bawah, jadi ia berlabuh dengan badan tegak dan tidak melintasi nama di sebelahnya
      const k = glide(dock);
      const bend = { x: lerp(roam.x, berth.x, 0.75), y: lerp(roam.y, berth.y, 0.4) };
      const x = lerp(lerp(roam.x, bend.x, k), lerp(bend.x, berth.x, k), k);
      const y = lerp(lerp(roam.y, bend.y, k), lerp(bend.y, berth.y, k), k);
      const scale = lerp(1, AVATAR / r, k);
      const lean = dock > 0 && dt > 0 ? clamp((x - shown.x) / dt / (r * 13), -1.15, 1.15) : roam.tilt;
      tilt = still ? 0.12 : tilt + (lean - tilt) * (1 - Math.exp(-dt * (dock > 0 ? 7 : 14)));
      shown = { x, y };
      at.current = shown;

      // Lewat dari tepi bawah layar: tidak digambar, dan tidak bisa dicapai lewat keyboard
      const out = y - r * 1.3 > screen.h;
      if (out !== below) setSunk((below = out));
      if (show > 0 && !out && !seen) view?.replace();
      seen = show > 0 && !out;

      const dpr = window.devicePixelRatio || 1;
      body.style.visibility = seen ? "visible" : "hidden";
      body.style.transform = `translate3d(${Math.round(x * dpr) / dpr}px, ${Math.round(y * dpr) / dpr}px, 0)`;
      // Bidang klik mengikuti lonceng & pangkal ekornya
      button.style.transform = `translate(${(-Math.sin(tilt) * r * 0.45).toFixed(1)}px, ${(Math.cos(tilt) * r * 0.45).toFixed(1)}px)`;
      button.style.pointerEvents = through ? "none" : "";
      const fade = easeInOut(show);
      if (seen && view) view.draw(dt, t, { x, y, tilt, phase: roam.phase, scale, excite, fade });
      else if (svgRef.current) {
        svgRef.current.style.transform = `rotate(${tilt.toFixed(3)}rad) scale(${scale.toFixed(3)})`;
        svgRef.current.style.opacity = fade.toFixed(2);
      }

      // Berhenti saat tidak terlihat; reduced motion: cukup sampai jendela chat selesai bergerak
      const waiting = out && dock === 0 && !p.docked && roof > bounds.bottom;
      if (born && !waiting && (!still || now - wokeAt < 900)) raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (dead) return;
      if (!ready) {
        const p = props();
        if (!p.away || p.docked) load();
        return;
      }
      wokeAt = performance.now();
      if (raf) return;
      last = wokeAt;
      raf = requestAnimationFrame(frame);
    };
    const load = async () => {
      if (loading || dead) return;
      loading = true;
      try {
        await Promise.race([seaReady, wait(8000)]);
        await afterAscent(900);
        const context = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "high-performance" });
        if (!context) throw new Error("WebGL2 tidak tersedia");
        const [{ JellyView }] = await Promise.all([import("@/components/ocean/jelly-view"), gpuIdle(context)]);
        if (dead) return;
        const made = new JellyView(canvas, context, r, phone);
        await made.prepare();
        if (dead) return made.dispose();
        view = made;
      } catch {
        if (dead) return;
        setFlat(true);
      }
      ready = true;
      measure();
      start();
    };

    // Dimuat saat browser senggang, jadi sudah siap waktu pertama kali dibutuhkan
    const later = window.setTimeout(() => ("requestIdleCallback" in window ? requestIdleCallback(load, { timeout: 4000 }) : load()), 1500);

    const onResize = () => {
      measure();
      // Jendela mengecil: ia berenang masuk dari balik tepi layar, bukan dari jauh di luar
      if (roam.x > screen.w + r * 2) {
        roam.x = screen.w + r * 2;
        view?.replace();
      }
      start();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || (e.clientX === pointer.x && e.clientY === pointer.y)) return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.at = t;
      keyboard = false;
    };
    const onLeave = () => (pointer.at = -10);
    const onPress = () => {
      pressed = true;
      kick = 1;
    };
    const onRelease = () => (pressed = false);
    const onFocus = () => (keyboard = button.matches(":focus-visible"));
    const onBlur = () => (keyboard = false);
    const onLost = (e: Event) => {
      e.preventDefault();
      view = null;
      setFlat(true);
    };

    measure();
    wake.current = start;
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", start, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onRelease);
    window.addEventListener("pointercancel", onRelease);
    document.documentElement.addEventListener("pointerleave", onLeave);
    button.addEventListener("pointerdown", onPress);
    button.addEventListener("focus", onFocus);
    button.addEventListener("blur", onBlur);
    canvas.addEventListener("webglcontextlost", onLost);
    reduce.addEventListener("change", start);

    return () => {
      dead = true;
      wake.current = () => {};
      window.clearTimeout(later);
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", start);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onRelease);
      window.removeEventListener("pointercancel", onRelease);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      button.removeEventListener("pointerdown", onPress);
      button.removeEventListener("focus", onFocus);
      button.removeEventListener("blur", onBlur);
      canvas.removeEventListener("webglcontextlost", onLost);
      reduce.removeEventListener("change", start);
      view?.dispose();
    };
  }, [buttonRef, slot]);

  // Keadaan berubah (intro selesai, pindah halaman, chat dibuka/ditutup): bangunkan loop yang sedang berhenti
  useEffect(() => wake.current(), [away, surface, docked, busy]);

  return (
    <div ref={bodyRef} className="pointer-events-none invisible absolute left-0 top-0 will-change-transform">
      {flat ? (
        <div ref={svgRef} aria-hidden className="absolute -left-(--r) -top-(--r) w-[calc(var(--r)*2)] origin-[50%_var(--r)]">
          <SeaJelly className="block w-full" />
        </div>
      ) : (
        <canvas ref={canvasRef} aria-hidden className="absolute max-w-none -translate-x-1/2 -translate-y-1/2" />
      )}
      <button
        ref={buttonRef}
        type="button"
        onClick={() => onOpen(at.current)}
        aria-expanded={docked}
        aria-controls="sea-ai-panel"
        aria-label={label}
        inert={away || sunk || docked}
        className={`absolute size-[calc(var(--r)*2.6)] -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline-2 focus-visible:outline-accent ${away || sunk || docked ? "" : "pointer-events-auto"}`}
      />
    </div>
  );
}
