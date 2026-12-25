/*
 * "Otak" ubur-ubur SEA AI (free-jelly.tsx): berenang bebas di layar dengan cara ubur-ubur asli, dalam piksel layar.
 * - Naik dan menyamping dengan denyut (dorong, lalu meluncur); turun dengan membiarkan badannya tenggelam
 * - Tujuannya dipilih di air yang kosong: tombol, tautan, isian, dan teks dihindari (Scout)
 * - Kalau halaman digulir dan ia jadi menutupi sesuatu, ia pindah
 * Tidak memakai three.js supaya bisa dipakai juga oleh versi SVG (tanpa WebGL).
 */

export type Bounds = { left: number; top: number; right: number; bottom: number };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export class Roamer {
  x = 0;
  y = 0;
  /** Kemiringan badan dari tegak (radian, positif = condong ke kanan) */
  tilt = 0;
  /** Denyut: pecahannya = posisi dalam satu denyut (dipakai juga oleh model 3D) */
  phase = 0;
  target = { x: 0, y: 0 };
  /** Lama diam di tujuan sekarang (detik) */
  rested = 0;
  private vx = 0;
  private vy = 0;

  /** `r` = jari-jari lonceng (px); semua kecepatan dihitung dari ukuran badan */
  constructor(public r: number) {}

  place(x: number, y: number) {
    this.x = this.target.x = x;
    this.y = this.target.y = y;
    this.vx = this.vy = 0;
    this.rested = 0;
  }

  goTo(x: number, y: number) {
    this.target.x = x;
    this.target.y = y;
    this.rested = 0;
  }

  /** `calm` 0..1: ditahan diam (kursor mendekat). `haste` > 1: berenang lebih cepat (masuk/keluar layar) */
  step(dt: number, t: number, calm = 0, haste = 1) {
    const { r } = this;
    const dx = this.target.x - this.x;
    const dy = this.target.y - this.y;
    const far = Math.hypot(dx, dy) / r;
    const side = clamp(dx / (r * 3), -1, 1);
    const climb = clamp(-dy / (r * 2.2), 0, 1);
    const drop = clamp(dy / (r * 2.5), 0, 1);

    // Badan condong ke arah tujuan. Tujuan di bawah: tetap tegak atau menyamping, karena ubur-ubur turun dengan tenggelam
    const aim = far > 0.7 ? clamp(Math.atan2(dx, -dy), -1.15, 1.15) * Math.max(climb, Math.abs(side)) : 0;
    const lean = aim * (1 - calm) + Math.sin(t * 0.5) * 0.1;
    this.tilt += (lean - this.tilt) * (1 - Math.exp(-dt * 1.7 * haste));

    // Di tujuan ia hanya berdenyut pelan secukupnya untuk tidak tenggelam
    const effort = Math.max(climb, Math.abs(side) * 0.9, 0.16) * (1 - 0.75 * calm);
    this.phase += dt / (3.3 - 1.9 * effort) * (0.6 + 0.4 * haste);
    const p = this.phase - Math.floor(this.phase);
    const push = p < 0.22 ? Math.sin((p / 0.22) * Math.PI) * 17 * r * effort * haste : 0;
    this.vx += Math.sin(this.tilt) * push * dt;
    this.vy -= Math.cos(this.tilt) * push * dt * (1 - drop * 0.85);
    this.vy += (0.5 + 2.1 * drop * haste) * r * dt * (1 - calm);
    const drag = Math.exp(-dt * (1.15 + 4 * calm));
    this.vx *= drag;
    this.vy *= drag;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.rested = far < 1.6 ? this.rested + dt : 0;
  }

  /** Meluncur dengan sisa lajunya, tanpa mengayuh (mulai menuju jendela chat): tidak berhenti mendadak saat diklik */
  coast(dt: number) {
    const drag = Math.exp(-dt * 2);
    this.vx *= drag;
    this.vy *= drag;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  /** Terbawa air saat halaman digulir */
  drift(dy: number) {
    this.y += dy;
  }

  /** Tidak keluar dari layar, seperti menyentuh dinding air yang lunak */
  keepInside(b: Bounds) {
    const x = clamp(this.x, b.left, b.right);
    const y = clamp(this.y, b.top, b.bottom);
    if (x !== this.x) this.vx *= 0.5;
    if (y !== this.y) this.vy *= 0.5;
    this.x += (x - this.x) * 0.2;
    this.y += (y - this.y) * 0.2;
  }
}

const CONTROLS = 'a, button, input, textarea, select, label, summary, iframe, [role="button"], [role="dialog"], [role="tab"]';
const TEXT = "p, h1, h2, h3, h4, li, dt, dd, blockquote, figcaption, pre, table";

/** Elemen teratas di titik ini, selain ubur-uburnya sendiri (`self`) */
const under = (x: number, y: number, self: Element) => document.elementsFromPoint(x, y).find((e) => !self.contains(e));

/**
 * Ada tombol, tautan, atau isian kecil tepat di titik ini? Kartu besar yang seluruhnya tautan tidak dihitung: masih
 * banyak bagian lain yang bisa diklik.
 */
export function controlAt(x: number, y: number, r: number, self: Element) {
  const box = under(x, y, self)?.closest(CONTROLS)?.getBoundingClientRect();
  return Boolean(box && Math.min(box.width, box.height) < r * 3);
}

/** Seberapa mengganggu kalau ia berhenti di sini: 0 = air kosong */
export function clutterAt(x: number, y: number, r: number, self: Element) {
  let cost = 0;
  for (const [dx, dy] of [[0, 0], [-r, 0], [r, 0], [0, -r], [0, r], [0, r * 2.2]]) {
    const el = under(x + dx, y + dy, self);
    if (!el) cost += 1;
    else if (el.closest(CONTROLS)) cost += 5;
    else if (el.closest(TEXT)) cost += 3;
    else if (el.closest("img, figure")) cost += 1;
  }
  return cost;
}

/**
 * Mencari tempat istirahat berikutnya sambil beristirahat: satu titik acak per frame supaya halaman tidak tersendat.
 * Dipilih yang paling kosong, enak direnangi, dan tidak di tengah layar (tempat mata membaca).
 */
export class Scout {
  tries = 0;
  best = { x: 0, y: 0, clutter: Infinity, score: Infinity };

  reset() {
    this.tries = 0;
    this.best = { x: 0, y: 0, clutter: Infinity, score: Infinity };
  }

  look(from: { x: number; y: number }, b: Bounds, r: number, self: Element) {
    this.tries++;
    const w = Math.max(1, b.right - b.left);
    const h = Math.max(1, b.bottom - b.top);
    const u = Math.random();
    const x = b.left + u * w;
    const y = b.top + Math.random() * h;
    const reach = Math.min(w, h * 1.3) * 0.5;
    const off = Math.abs(Math.hypot(x - from.x, y - from.y) - reach) / reach;
    const clutter = clutterAt(x, y, r, self);
    const score = clutter + off * 2.5 + (1 - Math.abs(u * 2 - 1)) * 1.5 + Math.random();
    if (score < this.best.score) this.best = { x, y, clutter, score };
  }
}
