/*
 * Lumba-lumba & paus prosedural (tanpa file model). Di sini cara membangunnya + bentuk lumba-lumba; bentuk paus di whale.ts.
 * - Badan: irisan demi irisan dari profil spline (BodyPlan.keys), lengkap dengan garis mulut, lipatan dahi, dan kelopak mata
 * - Sirip: bilah berpenampang sayap di antara tepi depan & tepi belakangnya. Pangkalnya melengkung sampai menyinggung kulit
 *   badan, jadi sirip terlihat tumbuh dari badan, bukan ditempel
 * - Gerak: tiap titik menempel di tulang punggung (aSpine). Lengkung tulangnya dihitung tiap frame oleh swimmer.ts
 * - Di permukaan, badannya memantul di air (reflectionMaterial)
 *
 * Atribut: aSpine 0 = ujung moncong … 1 = pangkal ekor; aLimb = sirip dada (0 pangkal … ±1 ujung, tanda = sisi badan);
 * aGloss 1 = bola mata; aRound = letak di keliling badan, untuk kulit bermotif (BodyPlan.skin).
 * Satuan: 1 = 1 meter. Badan sepanjang 2,2 di sumbu z, kepala menghadap +z.
 */

import * as THREE from "three";

/** Panjang badan dari ujung moncong sampai pangkal ekor */
export const BODY_LEN = 2.2;
/** Jumlah ruas tulang punggung */
export const BONES = 20;

const zOf = (s: number) => BODY_LEN / 2 - s * BODY_LEN;
const sOf = (z: number) => (BODY_LEN / 2 - z) / BODY_LEN;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const sstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix3 = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);

/**
 * Irisan badan: [s, punggung, perut, setengah lebar, tinggi titik terlebar, bentuk punggung, bentuk perut].
 * Bentuk 2 = elips, lebih kecil = lancip, lebih besar = kotak.
 */
type Key = [number, number, number, number, number, number, number];
/** Tepi sirip di bidangnya sendiri: [ke belakang, menjauhi badan]. Titik ke-n tepi depan berpasangan dengan yang di belakang */
type Rail = [number, number][];
type Fin = {
  lead: Rail;
  trail: Rail;
  /** Setengah tebal dibanding lebar bilah, di pangkal & ujung */
  thick: [number, number];
  /** Jari-jari lengkung pertemuan dengan badan */
  fillet: number;
  /** Benjolan di tepi depan & takik di tepi belakang: [jumlah, besar] */
  knobs?: [number, number];
  nicks?: [number, number];
  /** Baris titik dari pangkal ke ujung (bawaan 13; perlu lebih rapat kalau tepinya bergelombang) */
  rows?: number;
};

export type BodyPlan = {
  keys: Key[];
  /** Ujung moncong membulat sepanjang ini (s) */
  snout: number;
  /** Ujung garis mulut (s); 0 = tanpa mulut */
  mouth: number;
  eye: { s: number; y: number; r: number } | null;
  /** Batas warna perut: [s, posisi 0 punggung … 1 perut, kelembutan] */
  belly: [number, number, number][];
  color: { back: number[]; flank: number[]; belly: number[]; fin: number[] };
  /** Benjolan kulit: [s, sudut 0 punggung … 1 perut, jari-jari]; dicerminkan ke sisi satunya */
  bumps?: [number, number, number][];
  /** Kulit bermotif yang digambar per piksel (whale.ts), menggantikan warna titik & material basah lumba-lumba */
  skin?: { id: string; color: string; relief: string };
  dorsal: Fin & { at: number };
  flipper: Fin & { at: number; y: number; droop: number; pitch: number };
  fluke: Fin & { at: number };
};

// Lumba-lumba hidung botol: moncong pendek tumpul, dahi (melon) membulat, badan berisi, pangkal ekor pipih & tinggi
export const DOLPHIN: BodyPlan = {
  keys: [
    [0.0, -0.014, -0.096, 0.038, -0.056, 2.3, 2.2],
    [0.028, -0.002, -0.104, 0.048, -0.057, 2.3, 2.2],
    [0.055, 0.01, -0.112, 0.057, -0.059, 2.3, 2.2],
    [0.075, 0.026, -0.119, 0.068, -0.062, 2.25, 2.2],
    [0.089, 0.07, -0.125, 0.084, -0.064, 2.15, 2.2],
    [0.106, 0.123, -0.133, 0.105, -0.063, 2.1, 2.2],
    [0.129, 0.161, -0.144, 0.127, -0.057, 2.05, 2.2],
    [0.158, 0.187, -0.159, 0.147, -0.046, 2.0, 2.2],
    [0.196, 0.205, -0.181, 0.164, -0.031, 2.0, 2.15],
    [0.25, 0.221, -0.207, 0.182, -0.014, 2.0, 2.1],
    [0.33, 0.24, -0.231, 0.2, -0.004, 2.0, 2.1],
    [0.42, 0.25, -0.24, 0.205, 0.0, 2.0, 2.1],
    [0.52, 0.238, -0.224, 0.188, 0.0, 2.0, 2.05],
    [0.62, 0.207, -0.19, 0.156, 0.0, 1.95, 2.0],
    [0.72, 0.167, -0.149, 0.117, 0.0, 1.9, 1.95],
    [0.82, 0.127, -0.111, 0.077, 0.0, 1.85, 1.9],
    [0.9, 0.096, -0.084, 0.049, 0.0, 1.8, 1.85],
    [0.96, 0.068, -0.06, 0.031, 0.0, 1.8, 1.8],
    [1.01, 0.034, -0.031, 0.02, 0.0, 1.9, 1.9],
    [1.055, 0.008, -0.008, 0.009, 0.0, 2.0, 2.0],
  ],
  snout: 0.021,
  mouth: 0.153,
  eye: { s: 0.178, y: -0.008, r: 0.022 },
  belly: [
    [0.0, 0.52, 0.02],
    [0.12, 0.52, 0.03],
    [0.18, 0.555, 0.045],
    [0.28, 0.585, 0.075],
    [0.45, 0.64, 0.1],
    [0.6, 0.715, 0.11],
    [0.75, 0.83, 0.12],
    [0.9, 1.08, 0.1],
    [1.055, 1.2, 0.1],
  ],
  color: {
    back: [0.068, 0.081, 0.104],
    flank: [0.19, 0.211, 0.248],
    belly: [0.66, 0.665, 0.655],
    fin: [0.05, 0.059, 0.077],
  },
  dorsal: {
    at: 0.4,
    lead: [[-0.05, -0.1], [0.0, 0.0], [0.056, 0.084], [0.122, 0.153], [0.195, 0.199], [0.262, 0.22], [0.31, 0.221], [0.328, 0.212]],
    trail: [[0.43, -0.1], [0.352, 0.0], [0.308, 0.049], [0.284, 0.096], [0.278, 0.137], [0.288, 0.17], [0.308, 0.196], [0.328, 0.212]],
    thick: [0.085, 0.07],
    fillet: 0.055,
  },
  flipper: {
    at: 0.288,
    y: -0.12,
    droop: 0.74,
    pitch: 0.14,
    lead: [[-0.1, -0.1], [-0.088, 0.0], [-0.062, 0.09], [-0.008, 0.182], [0.065, 0.262], [0.138, 0.314], [0.194, 0.337], [0.218, 0.336]],
    trail: [[0.085, -0.1], [0.088, 0.0], [0.11, 0.072], [0.135, 0.138], [0.162, 0.204], [0.187, 0.264], [0.206, 0.312], [0.218, 0.336]],
    thick: [0.1, 0.075],
    fillet: 0.042,
  },
  fluke: {
    at: 0.935,
    lead: [[0.0, 0.0], [0.03, 0.05], [0.075, 0.13], [0.13, 0.215], [0.19, 0.291], [0.25, 0.342], [0.298, 0.362], [0.322, 0.36]],
    trail: [[0.226, 0.0], [0.268, 0.045], [0.286, 0.108], [0.284, 0.174], [0.284, 0.24], [0.294, 0.298], [0.308, 0.342], [0.322, 0.36]],
    thick: [0.08, 0.06],
    fillet: 0.026,
  },
};

/** Spline kubik dengan lengkung menerus (C2): kilau di kulit mengalir tanpa patahan di tiap titik kendali */
export function spline(xs: number[], ys: number[]) {
  const n = xs.length;
  const m = new Array<number>(n).fill(0);
  const u = new Array<number>(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const w = xs[i + 1] - xs[i - 1];
    const sig = (xs[i] - xs[i - 1]) / w;
    const p = sig * m[i - 1] + 2;
    const d = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]) - (ys[i] - ys[i - 1]) / (xs[i] - xs[i - 1]);
    m[i] = (sig - 1) / p;
    u[i] = ((6 * d) / w - sig * u[i - 1]) / p;
  }
  for (let i = n - 2; i >= 0; i--) m[i] = m[i] * m[i + 1] + u[i];
  return (at: number) => {
    const x = clamp(at, xs[0], xs[n - 1]);
    let i = 0;
    while (i < n - 2 && x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const a = (xs[i + 1] - x) / h;
    const b = 1 - a;
    return a * ys[i] + b * ys[i + 1] + (((a ** 3 - a) * m[i] + (b ** 3 - b) * m[i + 1]) * h * h) / 6;
  };
}

type Slice = { up: number; down: number; w: number; cy: number; nu: number; nl: number };

/** Permukaan badan: dipakai untuk membuat irisan dan untuk menempelkan pangkal sirip tepat di kulitnya */
class Hull {
  readonly end: number;
  private table: Slice[] = [];
  private static readonly N = 600;

  constructor(plan: BodyPlan) {
    const xs = plan.keys.map((k) => k[0]);
    const f = [1, 2, 3, 4, 5, 6].map((c) => spline(xs, plan.keys.map((k) => k[c])));
    this.end = xs[xs.length - 1];
    for (let i = 0; i <= Hull.N; i++) {
      const s = (i / Hull.N) * this.end;
      const [top, bottom, w, cy, nu, nl] = f.map((fn) => fn(s));
      // Ujung moncong membulat seperti seperempat lingkaran
      const cap = s < plan.snout ? Math.sqrt(1 - (1 - s / plan.snout) ** 2) : 1;
      this.table.push({ up: (top - cy) * cap, down: (cy - bottom) * cap, w: w * cap, cy, nu, nl });
    }
  }

  at(s: number): Slice {
    const f = clamp(s / this.end) * Hull.N;
    const i = Math.min(Hull.N - 1, Math.floor(f));
    const a = this.table[i];
    const b = this.table[i + 1];
    const t = f - i;
    return {
      up: Math.max(1e-4, lerp(a.up, b.up, t)),
      down: Math.max(1e-4, lerp(a.down, b.down, t)),
      w: Math.max(1e-4, lerp(a.w, b.w, t)),
      cy: lerp(a.cy, b.cy, t),
      nu: lerp(a.nu, b.nu, t),
      nl: lerp(a.nl, b.nl, t),
    };
  }

  /** Negatif di dalam badan, 0 di kulit, positif di luar */
  field(p: THREE.Vector3) {
    const c = this.at(sOf(p.z));
    const over = p.y >= c.cy;
    const n = over ? c.nu : c.nl;
    return (Math.pow(Math.abs(p.x) / c.w, n) + Math.pow(Math.abs(p.y - c.cy) / (over ? c.up : c.down), n)) ** (1 / n) - 1;
  }

  /** Arah tegak lurus kulit (menghadap keluar) di dekat titik p */
  normal(p: THREE.Vector3, out = new THREE.Vector3()) {
    const e = 1e-3;
    const q = p.clone();
    const d = (axis: "x" | "y" | "z") => {
      q[axis] = p[axis] + e;
      const a = this.field(q);
      q[axis] = p[axis] - e;
      const b = this.field(q);
      q[axis] = p[axis];
      return (a - b) / (2 * e);
    };
    return out.set(d("x"), d("y"), d("z"));
  }

  /** Geser p ke titik terdekat di kulit */
  project(p: THREE.Vector3) {
    const g = new THREE.Vector3();
    for (let i = 0; i < 8; i++) {
      const f = this.field(p);
      if (Math.abs(f) < 1e-5) break;
      this.normal(p, g);
      p.addScaledVector(g, -f / Math.max(1e-6, g.lengthSq()));
    }
    return p;
  }
}

/** Kumpulan titik satu bagian tubuh (badan, sirip, mata) sebelum digabung */
class Part {
  pos: number[] = [];
  col: number[] = [];
  spine: number[] = [];
  limb: number[] = [];
  /** Letak di kulit untuk material bermotif (lihat whale.ts): sudut di badan, −1…−2 di sirip, −4 = warna titik apa adanya */
  round: number[] = [];
  gloss = 0;
  idx: number[] = [];
  /** Satu titik yang diketahui menghadap ke mana, untuk memastikan segitiganya tidak terbalik. Tanpa ini: dari pusat badannya */
  probe: { id: number; dir: THREE.Vector3 } | null = null;
  /** Normal yang ditentukan sendiri (pangkal sirip memakai normal kulit badan supaya sambungannya tidak terlihat) */
  fixed = new Map<number, THREE.Vector3>();

  add(x: number, y: number, z: number, color: number[], spine: number, limb = 0, round = -4) {
    this.pos.push(x, y, z);
    this.col.push(...color);
    this.spine.push(spine);
    this.limb.push(limb);
    this.round.push(round);
    return this.pos.length / 3 - 1;
  }

  /** Jahit cincin-cincin titik yang berurutan (`rows` cincin berisi `n` titik) */
  weave(rows: number, n: number, from = 0) {
    for (let j = 0; j < rows - 1; j++) {
      for (let k = 0; k < n; k++) {
        const a = from + j * n + k;
        const b = from + j * n + ((k + 1) % n);
        this.idx.push(a, a + n, b, b, a + n, b + n);
      }
    }
  }

  normals() {
    const { pos, idx } = this;
    const nor = new Float32Array(pos.length);
    const mid = new THREE.Vector3();
    const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const n = new THREE.Vector3();
    for (let i = 0; i < pos.length; i += 3) mid.add(n.fromArray(pos, i));
    mid.multiplyScalar(3 / pos.length);
    let volume = 0;
    for (let i = 0; i < idx.length; i += 3) {
      v.forEach((p, k) => p.fromArray(pos, idx[i + k] * 3).sub(mid));
      volume += n.crossVectors(v[1], v[2]).dot(v[0]);
      n.crossVectors(v[1].sub(v[0]), v[2].sub(v[0]));
      for (let k = 0; k < 3; k++) {
        const j = idx[i + k] * 3;
        nor[j] += n.x;
        nor[j + 1] += n.y;
        nor[j + 2] += n.z;
      }
    }
    // Segitiga harus menghadap keluar; urutannya terbalik di sirip sisi satunya (dicerminkan)
    if (this.probe) volume = n.fromArray(nor, this.probe.id * 3).dot(this.probe.dir);
    const flip = volume < 0 ? -1 : 1;
    if (flip < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    for (let i = 0; i < nor.length; i += 3) {
      n.set(nor[i], nor[i + 1], nor[i + 2]).multiplyScalar(flip).normalize();
      (this.fixed.get(i / 3) ?? n).toArray(nor, i);
    }
    return nor;
  }
}

/** Letak titik mata di kulit, sisi +x */
function eyeSpot(plan: BodyPlan, hull: Hull) {
  if (!plan.eye) return null;
  const c = hull.at(plan.eye.s);
  return hull.project(new THREE.Vector3(c.w, plan.eye.y, zOf(plan.eye.s)));
}

/** Warna kulit di s, sudut `q` (0 punggung … 0,5 sisi … 1 perut), dan ketinggian `h` */
function skin(plan: BodyPlan) {
  const xs = plan.belly.map((b) => b[0]);
  const edge = spline(xs, plan.belly.map((b) => b[1]));
  const soft = spline(xs, plan.belly.map((b) => b[2]));
  const { back, flank, belly } = plan.color;
  const { at, y } = plan.flipper;
  return (s: number, q: number, h: number) => {
    const side = mix3(back, flank, sstep(0.1, 0.54, q) * (1 - 0.55 * sstep(0.62, 0.98, s)));
    const e = edge(s);
    const w = soft(s);
    // Abu-abu di sisi badan turun sampai ke pangkal sirip dada
    const root = Math.hypot(Math.max(0, Math.abs(s - at) - 0.025) * BODY_LEN, h > y ? 0 : h - y);
    return mix3(side, belly, sstep(e - w, e + w, q) * (1 - 0.6 * sstep(0.1, 0.0, root)));
  };
}

function buildBody(plan: BodyPlan, hull: Hull, high: boolean) {
  const part = new Part();
  const tone = skin(plan);
  const half = high ? 24 : 14; // titik di tiap sisi, dari punggung ke perut
  const n = half * 2;
  const eye = eyeSpot(plan, hull);

  // Irisan rapat di moncong & dahi, renggang di badan; perubahannya bertahap supaya tidak ada garis di pantulan cahaya
  const cuts: number[] = [];
  const cap = high ? 7 : 4;
  for (let i = 1; i <= cap; i++) cuts.push(plan.snout * (1 - Math.cos((i / cap) * (Math.PI / 2))));
  for (let s = plan.snout; s < hull.end - 1e-3; ) {
    const gap = 0.0055 + 0.0105 * sstep(0.17, 0.36, s) - 0.006 * sstep(0.8, 0.95, s);
    s = Math.min(hull.end, s + gap * (high ? 1 : 1.9));
    cuts.push(s);
  }

  const tip = part.add(0, hull.at(0).cy, zOf(0), tone(0, 0.5, 0), 0, 0, 0.5);
  for (const s of cuts) {
    const c = hull.at(s);
    const talk = plan.mouth ? 1 - sstep(plan.mouth - 0.016, plan.mouth + 0.002, s) : 0;
    // Titik dirapatkan di sekitar garis mulut
    const pack = 0.55 * (1 - sstep(plan.mouth, plan.mouth + 0.12, s)) * (plan.mouth ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const h = k <= half ? k : n - k;
      const side = k <= half ? 1 : -1;
      const d = h / (half / 2) - 1; // −1 punggung, 0 garis mulut, 1 perut
      const th = (Math.PI / 2) * (1 + d - (pack * Math.sin(Math.PI * d)) / Math.PI);
      const cos = Math.cos(th);
      const e = 2 / (cos >= 0 ? c.nu : c.nl);
      let x = c.w * Math.pow(Math.sin(th), e);
      const y = c.cy + (cos >= 0 ? c.up : -c.down) * Math.pow(Math.abs(cos), e);
      let z = zOf(s);
      let color = tone(s, th / Math.PI, y);

      const row = h - half / 2; // 0 = tepat di garis mulut
      if (talk > 0) {
        // Celah mulut dengan bibir tipis di kedua sisinya
        const dent = row === 0 ? -0.0095 : Math.abs(row) === 1 ? 0.0018 : 0;
        x += dent * talk * clamp(s / plan.snout);
        if (row === 0) color = mix3(color, [0.02, 0.022, 0.028], 0.92 * talk);
        else if (row === 1) color = mix3(color, plan.color.flank, 0.5 * talk);
        // Rahang bawah sedikit lebih maju
        z += (row > 0 ? 0.014 : -0.003) * (1 - sstep(0, 0.07, s)) * clamp(Math.abs(row) / 2);
      }
      if (eye && plan.eye) {
        const r = Math.hypot(x - eye.x, y - eye.y, z - eye.z) / plan.eye.r;
        if (r < 4) {
          // Kelopak menonjol di sekeliling bola mata
          const bump = 0.007 * Math.exp(-((r / 1.8) ** 2)) - 0.01 * Math.exp(-((r / 0.9) ** 2));
          x += bump;
          color = mix3(color, plan.color.fin, 0.55 * sstep(2, 0.9, r));
        }
      }
      part.add(x * side, y, z, color, Math.min(s, hull.end), 0, th / Math.PI);
    }
  }
  for (let k = 0; k < n; k++) part.idx.push(tip, 1 + k, 1 + ((k + 1) % n));
  part.weave(cuts.length, n, 1);
  const last = 1 + (cuts.length - 1) * n;
  const end = part.add(0, 0, zOf(hull.end) - 0.006, tone(hull.end, 0.3, 0), hull.end, 0, 0.3);
  for (let k = 0; k < n; k++) part.idx.push(last + k, end, last + ((k + 1) % n));
  return part;
}

/** Tebal penampang sirip: tepi depan membulat, menipis ke belakang tanpa jadi setajam pisau */
const foil = (u: number) =>
  0.8 * 10 * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u ** 2 + 0.2843 * u ** 3 - 0.1036 * u ** 4) +
  0.2 * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2));

function buildFin(
  hull: Hull,
  fin: Fin,
  /** Titik asal, arah ke belakang, arah menjauhi badan, arah tegak lurus bilah */
  frame: { o: THREE.Vector3; back: THREE.Vector3; out: THREE.Vector3; up: THREE.Vector3 },
  high: boolean,
  color: (p: THREE.Vector3, reach: number, rootTone: number[]) => number[],
  tone: (s: number, q: number, h: number) => number[],
  limb: { side: number; s: number } | null,
  /** Seberapa putih kulitnya (0..1) di sisi atas (1), tepi (0), atau bawah (−1) sirip; hanya untuk kulit bermotif */
  pale: (over: number, reach: number) => number = () => 0,
) {
  const part = new Part();
  const half = high ? 10 : 7;
  const n = half * 2;
  const span = Math.max(...fin.lead.map((p) => p[1]));
  const vs = fin.lead.map((_, i) => i / (fin.lead.length - 1));
  const curve = (r: Rail, c: 0 | 1) => spline(vs, r.map((p) => p[c]));
  const [la, lb, ta, tb] = [curve(fin.lead, 0), curve(fin.lead, 1), curve(fin.trail, 0), curve(fin.trail, 1)];
  /** Tepi yang bergelombang: tonjolan membulat yang besarnya tidak seragam */
  const wavy = (v: number, [count, size]: [number, number] = [0, 0]) => {
    const f = v * count;
    const uneven = 0.55 + 0.45 * Math.abs(Math.sin(Math.floor(f) * 12.9 + 1.7));
    return size * uneven * Math.abs(Math.sin(Math.PI * f)) ** 1.4 * sstep(0.1, 0.26, v) * sstep(1, 0.93, v);
  };

  /** Titik ke-k penampang (0 = tepi depan, `half` = tepi belakang) sejauh v dari pangkal ke ujung */
  const at = (k: number, v: number) => {
    const j = k <= half ? k : n - k;
    const u = (1 - Math.cos((Math.PI * j) / half)) / 2;
    const [a0, b0, a1, b1] = [la(v) - wavy(v, fin.knobs), lb(v), ta(v) - wavy(v, fin.nicks), tb(v)];
    const thick = Math.hypot(a1 - a0, b1 - b0) * lerp(fin.thick[0], fin.thick[1], v) * foil(u) * (k <= half ? 1 : -1);
    return frame.o
      .clone()
      .addScaledVector(frame.back, lerp(a0, a1, u))
      .addScaledVector(frame.out, lerp(b0, b1, u))
      .addScaledVector(frame.up, thick);
  };
  const solve = (test: (v: number) => boolean, a: number, b: number) => {
    for (let i = 0; i < 18; i++) {
      const m = (a + b) / 2;
      if (test(m)) b = m;
      else a = m;
    }
    return b;
  };

  const tail = zOf(hull.end - 0.004);
  const bend = high ? [0, 0.16, 0.34, 0.54, 0.76, 1] : [0, 0.3, 0.62, 1];
  const rows = high ? (fin.rows ?? 13) : 8;
  const crowd = fin.rows ? 1.15 : 1.7; // baris makin rapat ke ujung sirip
  // Tiap garis dari pangkal ke ujung: menyinggung kulit → melengkung naik (Bézier) → sepanjang bilah
  const lines = Array.from({ length: n }, (_, k) => {
    const v0 = solve((v) => hull.field(at(k, v)) > 0, 0, 0.6);
    const c = at(k, v0);
    const dv = at(k, v0 + 0.02).sub(c);
    const du = at((k + 1) % n, v0).sub(at((k + n - 1) % n, v0));
    const away = new THREE.Vector3().crossVectors(du, dv);
    const centre = at(0, v0).add(at(half, v0)).multiplyScalar(0.5);
    if (away.dot(c.clone().sub(centre)) < 0) away.negate();
    const skinN = hull.normal(c).normalize();
    away.addScaledVector(skinN, -away.dot(skinN)).normalize();
    // Di tepi depan & belakang lengkungnya lebih panjang, searah aliran air
    const r = fin.fillet * (1 + 0.5 * Math.abs(away.dot(frame.back)));
    const root = hull.project(c.clone().addScaledVector(away, r));
    root.z = Math.max(root.z, tail);
    const v1 = solve((v) => at(k, v).distanceTo(c) > r, v0, 0.85);
    const a = at(k, v1);
    const line = bend.map((t) =>
      root.clone().multiplyScalar((1 - t) ** 2).addScaledVector(c, 2 * t * (1 - t)).addScaledVector(a, t * t),
    );
    for (let j = 1; j <= rows; j++) line.push(at(k, v1 + (1 - v1) * (1 - (1 - j / rows) ** crowd)));
    return { line, normal: hull.normal(root).normalize() };
  });

  for (let j = 0; j < bend.length + rows; j++) {
    lines.forEach(({ line, normal }, k) => {
      const p = line[j];
      const reach = clamp(p.clone().sub(frame.o).dot(frame.out) / span);
      const c = hull.at(sOf(p.z));
      const root = tone(sOf(p.z), Math.acos(clamp((p.y - c.cy) / (p.y >= c.cy ? c.up : c.down), -1, 1)) / Math.PI, p.y);
      const grip = j / (bend.length - 1);
      let s = Math.min(sOf(p.z), hull.end);
      // Sirip dada kaku mengikuti pundaknya, bukan melengkung bersama badan di belakangnya
      if (limb) s = lerp(s, limb.s, sstep(0.2, 1.4, grip));
      const white = pale(k % half ? (k < half ? 1 : -1) : 0, reach);
      const id = part.add(p.x, p.y, p.z, mix3(root, color(p, reach, root), sstep(0, 0.8, grip)), s, limb ? limb.side * reach * sstep(0, 1, grip) : 0, -1 - white);
      if (j === 0) part.fixed.set(id, normal);
      // Bilah panjang & tipis terlalu pipih untuk dihitung arahnya dari isi badannya
      if (k === half >> 1 && j === bend.length) part.probe = { id, dir: frame.up };
    });
  }
  part.weave(bend.length + rows, n);
  return part;
}

function buildEye(plan: BodyPlan, hull: Hull, side: number, high: boolean) {
  const spot = eyeSpot(plan, hull);
  if (!spot || !plan.eye) return null;
  const part = new Part();
  part.gloss = 1;
  const r = plan.eye.r;
  const out = hull.normal(spot).normalize();
  const [across, down] = high ? [14, 10] : [8, 6];
  const g = new THREE.SphereGeometry(r, across, down).getAttribute("position");
  // Bola mata tenggelam separuh; memanjang sedikit searah badan
  const o = spot.addScaledVector(out, -r * 0.62);
  for (let i = 0; i < g.count; i++) {
    part.add((o.x + g.getX(i)) * side, o.y + g.getY(i) * 0.86, o.z + g.getZ(i) * 1.12, [0.006, 0.006, 0.008], plan.eye.s);
  }
  const row = across + 1;
  for (let j = 0; j < down; j++) {
    for (let k = 0; k < across; k++) {
      const a = j * row + k;
      part.idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
    }
  }
  return part;
}

/** Benjolan bulat di kulit (kepala paus): kubah kecil yang pangkalnya menyatu dengan permukaan badan */
function buildBump(hull: Hull, [s, q, r]: [number, number, number], side: number, color: number[]) {
  const part = new Part();
  const c = hull.at(s);
  const cos = Math.cos(Math.PI * q);
  const e = 2 / (cos >= 0 ? c.nu : c.nl);
  const o = new THREE.Vector3(side * c.w * Math.sin(Math.PI * q) ** e, c.cy + (cos >= 0 ? c.up : -c.down) * Math.abs(cos) ** e, zOf(s));
  hull.project(o);
  const out = hull.normal(o).normalize();
  const a = new THREE.Vector3(0, 0, 1).addScaledVector(out, -out.z).normalize();
  const b = new THREE.Vector3().crossVectors(out, a);
  const n = 9;
  const rings = 4;
  const put = (up: number, away: number, k: number) => {
    const t = (k / n) * Math.PI * 2;
    const p = o.clone().addScaledVector(out, up).addScaledVector(a, Math.cos(t) * away).addScaledVector(b, Math.sin(t) * away);
    return part.add(p.x, p.y, p.z, color.map((v) => v * (0.8 + (0.7 * up) / r)), s);
  };
  const top = put(r * 0.62, 0, 0);
  part.probe = { id: top, dir: out };
  for (let j = 1; j <= rings; j++) {
    const f = (j / rings) * 1.75;
    for (let k = 0; k < n; k++) {
      const id = put(r * (0.62 * Math.cos(f) - (j === rings ? 0.12 : 0)), r * Math.sin(f) * (1 + 0.25 * (j / rings) ** 3), k);
      if (j === rings) part.fixed.set(id, out);
    }
  }
  for (let k = 0; k < n; k++) part.idx.push(top, 1 + k, 1 + ((k + 1) % n));
  part.weave(rings, n, 1);
  return part;
}

/** Membuat bentuknya sepotong demi sepotong: badan, tiap sirip, lalu digabung. Yang besar & rinci terlalu lama untuk satu giliran */
export function* growCetacean(plan: BodyPlan, detail: "high" | "low" = "high"): Generator<undefined, THREE.BufferGeometry> {
  const high = detail === "high";
  const hull = new Hull(plan);
  const tone = skin(plan);
  const { fin, flank } = plan.color;
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const parts: (Part | null)[] = [buildBody(plan, hull, high)];
  yield;

  const d = plan.dorsal;
  const ridge = hull.at(d.at + 0.06);
  parts.push(
    buildFin(
      hull,
      d,
      { o: V(0, ridge.cy + ridge.up, zOf(d.at)), back: V(0, 0, -1), out: V(0, 1, 0), up: V(1, 0, 0) },
      high,
      (_p, reach, root) => mix3(root, fin, 0.35 + 0.5 * reach),
      tone,
      null,
      () => 0.12,
    ),
  );
  yield;

  for (const side of [1, -1]) {
    const f = plan.flipper;
    const c = hull.at(f.at);
    const out = V(side * Math.cos(f.droop), -Math.sin(f.droop), 0);
    // Bilah sedikit mendongak supaya bagian atasnya terlihat dari samping
    const back = V(0, 0, -1).applyAxisAngle(out, -side * f.pitch);
    const up = V(0, 0, 0).crossVectors(out, back).multiplyScalar(side);
    const o = hull.project(V(side * c.w * 0.9, f.y, zOf(f.at)));
    parts.push(
      buildFin(hull, f, { o, back, out, up }, high, (_p, reach) => mix3(mix3(fin, flank, 0.28), fin, reach), tone, { side, s: f.at }, (over, reach) =>
        // Punggung sirip gelap dengan tepi depan berbelang, bawahnya putih kecuali di pangkal
        lerp(0.05, over > 0 ? 0.2 + 0.22 * reach : over < 0 ? 1 : 0.66, sstep(0.06, 0.3, reach)),
      ),
    );
    yield;
    const k = plan.fluke;
    parts.push(
      buildFin(
        hull,
        k,
        { o: V(0, 0, zOf(k.at)), back: V(0, 0, -1), out: V(side, 0, 0), up: V(0, 1, 0) },
        high,
        (p, reach) => mix3(fin, flank, (p.y < 0 ? 0.3 : 0.12) * (1 - reach * 0.6)),
        tone,
        null,
        (over, reach) => (over < 0 ? 0.85 - 0.5 * reach : over > 0 ? 0.1 : 0.2),
      ),
    );
    yield;
    parts.push(buildEye(plan, hull, side, high));
    for (const bump of high ? (plan.bumps ?? []) : []) {
      if (side > 0 || (bump[1] > 0 && bump[1] < 1)) parts.push(buildBump(hull, bump, side, mix3(plan.color.back, plan.color.belly, bump[1] > 0.5 ? 0.62 : 0.06)));
    }
  }

  yield;
  const all = parts.filter((p) => p !== null);
  const g = new THREE.BufferGeometry();
  const attr = (name: string, data: number[] | Float32Array, size: number) =>
    g.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
  attr("normal", all.flatMap((p) => Array.from(p.normals())), 3);
  attr("position", all.flatMap((p) => p.pos), 3);
  attr("color", all.flatMap((p) => p.col), 3);
  attr("aSpine", all.flatMap((p) => p.spine), 1);
  attr("aLimb", all.flatMap((p) => p.limb), 1);
  attr("aGloss", all.flatMap((p) => p.spine.map(() => p.gloss)), 1);
  if (plan.skin) attr("aRound", all.flatMap((p) => p.round), 1);
  let base = 0;
  g.setIndex(
    all.flatMap((p) => {
      const idx = p.idx.map((i) => i + base);
      base += p.spine.length;
      return idx;
    }),
  );
  g.computeBoundingSphere();
  return g;
}

export function buildCetacean(plan: BodyPlan, detail?: "high" | "low") {
  const steps = growCetacean(plan, detail);
  for (;;) {
    const { done, value } = steps.next();
    if (done) return value;
  }
}

/** Sendi sirip dada (sisi +x) untuk diputar di shader */
export const shoulderOf = (plan: BodyPlan) => {
  const hull = new Hull(plan);
  const f = plan.flipper;
  return hull.project(new THREE.Vector3(hull.at(f.at).w * 0.9, f.y, zOf(f.at)));
};

export type SwimUniforms = {
  /** Letak tiap ruas tulang punggung (xyz) dan putarannya (kuaternion) */
  uBone: { value: Float32Array };
  uTurn: { value: Float32Array };
  uShoulder: { value: THREE.Vector3 };
  /** Kepakan sirip dada kanan & kiri (radian, positif = naik) */
  uFlap: { value: THREE.Vector2 };
  /** Lentur ujung sirip ekor (m, positif = ke atas) */
  uFlex: { value: number };
  uTime: { value: number };
  uCaustic: { value: number };
  uRim: { value: number };
  /** Cahaya langit & air yang memantul ke sisi yang menghadap kamera (matahari/bulan ada di belakangnya) */
  uFill: { value: THREE.Color };
};

/** Tulang punggung di shader, dipakai bersama oleh kulit dan pantulannya di air */
const SPINE_GLSL = /* glsl */ `
#define BONES ${BONES}
attribute float aSpine;
uniform vec3 uBone[BONES];
uniform vec4 uTurn[BONES];
vec3 swTurn(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
// Pindahkan titik dari badan yang lurus ke badan yang melengkung; q = putaran di titik itu
vec3 swBend(vec3 p, out vec4 q) {
  float s = clamp(aSpine, 0.0, 1.0);
  float f = s * float(BONES - 1);
  int i = int(min(floor(f), float(BONES - 2)));
  float k = f - float(i);
  vec4 qa = uTurn[i], qb = uTurn[i + 1];
  q = normalize(mix(qa, qb, k));
  // Hermite: punggung melengkung mulus di antara dua ruas, bukan patah
  vec3 h = vec3(0.0, 0.0, ${(-BODY_LEN / (BONES - 1)).toFixed(6)});
  float k2 = k * k, k3 = k2 * k;
  vec3 c = (2.0 * k3 - 3.0 * k2 + 1.0) * uBone[i] + (k3 - 2.0 * k2 + k) * swTurn(qa, h)
    + (3.0 * k2 - 2.0 * k3) * uBone[i + 1] + (k3 - k2) * swTurn(qb, h);
  return c + swTurn(q, vec3(p.xy, p.z - (${(BODY_LEN / 2).toFixed(2)} - ${BODY_LEN.toFixed(2)} * s)));
}`;

const TILT_GLSL = /* glsl */ `#include <lights_lambert_pars_fragment>
// Miringkan normal menurut beda tinggi permukaan (m) ke piksel sebelahnya
vec3 swTilt(vec3 n, vec2 dh) {
  vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
  vec3 rx = cross(dy, n), ry = cross(n, dx);
  float det = dot(dx, rx);
  return normalize(abs(det) * n - sign(det) * (dh.x * rx + dh.y * ry));
}`;

const WET_GLSL = /* glsl */ `#include <lights_physical_fragment>
// Kilap basah hanya ada di atas air. Di dalam air indeks bias kulit & air hampir sama, jadi pantulan cerminnya hilang.
// Sirip ekor yang datar selalu diredam: kalau tidak, ia memantulkan matahari jadi putih polos. Mata selalu mengilap.
float swWet = max(smoothstep(-0.3, 0.1, vSwimWorld.y), vGloss);
float swFlat = smoothstep(-0.92, -1.08, vSwimLocal.z);
material.clearcoat *= mix(0.05, 1.0, swWet) * (1.0 - swFlat);
material.specularF90 *= mix(1.0, 0.1, swFlat);
material.roughness = mix(mix(max(material.roughness, 0.7), material.roughness, swWet), 0.12, vGloss);`;

/** Material kulit basah: clearcoat untuk kilap air, guratan halus, dan kaustik (pola cahaya) saat dekat permukaan. */
export function cetaceanMaterial(plan: BodyPlan = DOLPHIN) {
  // Diam lurus sampai swimmer.ts menggerakkannya
  const bone = new Float32Array(BONES * 3);
  const turn = new Float32Array(BONES * 4);
  for (let i = 0; i < BONES; i++) {
    bone[i * 3 + 2] = zOf(i / (BONES - 1));
    turn[i * 4 + 3] = 1;
  }
  const uniforms: SwimUniforms = {
    uBone: { value: bone },
    uTurn: { value: turn },
    uShoulder: { value: shoulderOf(plan) },
    uFlap: { value: new THREE.Vector2() },
    uFlex: { value: 0 },
    uTime: { value: 0 },
    uCaustic: { value: 0 },
    uRim: { value: 0 },
    uFill: { value: new THREE.Color(0, 0, 0) },
  };
  const { skin } = plan;
  // Yang berkulit motif selalu di dalam air: kulitnya tidak mengilap, jadi cukup material paling ringan
  const mat = skin
    ? new THREE.MeshLambertMaterial({ vertexColors: true })
    : new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.44,
        metalness: 0,
        clearcoat: 0.7,
        clearcoatRoughness: 0.24,
        specularIntensity: 0.6,
      });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
${SPINE_GLSL}
attribute float aLimb;
attribute float aGloss;
${skin ? "attribute float aRound;\nvarying vec2 vSkin;" : ""}
uniform vec3 uShoulder;
uniform vec2 uFlap;
uniform float uFlex;
varying vec3 vSwimWorld;
varying vec3 vSwimLocal;
varying float vSwimUp;
varying float vGloss;`,
      )
      .replace(
        "#include <beginnormal_vertex>",
        /* glsl */ `#include <beginnormal_vertex>
vec3 swP = position;
if (aLimb != 0.0) {
  float side = sign(aLimb);
  float a = side * (side > 0.0 ? uFlap.x : uFlap.y) * smoothstep(0.0, 0.6, abs(aLimb));
  mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a));
  vec2 joint = vec2(uShoulder.x * side, uShoulder.y);
  swP.xy = joint + m * (swP.xy - joint);
  objectNormal.xy = m * objectNormal.xy;
}
swP.y += uFlex * pow(smoothstep(0.03, 0.34, abs(position.x)), 1.5) * step(0.9, aSpine);
vec4 swQ;
swP = swBend(swP, swQ);
objectNormal = swTurn(swQ, objectNormal);`,
      )
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `#include <begin_vertex>
transformed = swP;
vSwimLocal = position;
vSwimWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
vSwimUp = normalize(mat3(modelMatrix) * objectNormal).y;
vGloss = aGloss;
${skin ? "vSkin = vec2(aSpine, aRound);" : ""}`,
      );
    shader.fragmentShader = (skin ? shader.fragmentShader : shader.fragmentShader.replace("#include <lights_physical_fragment>", WET_GLSL))
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
uniform float uTime;
uniform float uCaustic;
uniform float uRim;
uniform vec3 uFill;
varying vec3 vSwimWorld;
varying vec3 vSwimLocal;
varying float vSwimUp;
varying float vGloss;
${skin ? "varying vec2 vSkin;" : ""}
float swHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float swNoise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(swHash(i), swHash(i + vec3(1,0,0)), f.x), mix(swHash(i + vec3(0,1,0)), swHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(swHash(i + vec3(0,0,1)), swHash(i + vec3(1,0,1)), f.x), mix(swHash(i + vec3(0,1,1)), swHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float swCaustic(vec2 p, float t) {
  vec2 q = p * 1.7;
  float c = 0.0;
  for (int i = 0; i < 3; i++) {
    q = vec2(q.x + sin(q.y * 1.6 + t * 0.9), q.y + cos(q.x * 1.3 - t * 0.7));
    c += 1.0 / (1.0 + 7.0 * abs(sin(q.x) + cos(q.y)));
  }
  return pow(c / 3.0, 2.2);
}`,
      )
      .replace("#include <lights_lambert_pars_fragment>", TILT_GLSL)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>\n${
          skin?.color ??
          // Guratan halus memanjang searah badan, di ruang lokal supaya ikut bergerak bersama kulitnya
          "diffuseColor.rgb *= mix(0.88 + 0.17 * swNoise(vSwimLocal * vec3(17.0, 17.0, 2.6)) + 0.07 * swNoise(vSwimLocal * vec3(46.0, 46.0, 9.0)), 1.0, vGloss);"
        }`,
      )
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${skin?.relief ?? ""}`)
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * swCaustic(vSwimWorld.xz, uTime) * uCaustic * clamp(vSwimUp * 0.8 + 0.4, 0.0, 1.0);
float swFace = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
totalEmissiveRadiance += diffuseColor.rgb * uFill * (0.35 + 0.65 * swFace);
// Cahaya tepi (bulan dari belakang): siluet tetap terbaca di laut malam
totalEmissiveRadiance += vec3(0.1, 0.2, 0.34) * uRim * pow(1.0 - swFace, 2.5) * (1.0 - vGloss);`,
      );
  };
  mat.customProgramCacheKey = () => skin?.id ?? "cetacean-v8";
  return { material: mat, uniforms };
}

/**
 * Pantulan di permukaan air (y = 0): siluet gelap yang dipecah riak, makin samar makin tinggi badannya dari air. Dipakai di
 * mesh anak dengan geometri yang sama; bagian yang masih di dalam air tidak digambar.
 */
export function reflectionMaterial({ uBone, uTurn, uTime }: SwimUniforms) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uBone, uTurn, uTime, uInk: { value: new THREE.Color() } },
    vertexShader: /* glsl */ `
${SPINE_GLSL}
uniform float uTime;
varying vec2 vMirror;
void main() {
  vec4 q;
  vec3 p = (modelMatrix * vec4(swBend(position, q), 1.0)).xyz;
  vMirror = p.xy;
  float d = max(p.y, 0.0);
  p.x += (sin(d * 11.0 - uTime * 2.1) * 0.05 + sin(d * 23.0 + uTime * 1.3) * 0.025) * smoothstep(0.0, 0.5, d);
  gl_Position = projectionMatrix * viewMatrix * vec4(p.x, -p.y, p.z, 1.0);
}`,
    fragmentShader: /* glsl */ `
uniform vec3 uInk;
uniform float uTime;
varying vec2 vMirror;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  if (vMirror.y < 0.0) discard;
  float ripple = noise(vec2(vMirror.x * 1.6, vMirror.y * 9.0 - uTime * 0.7)) + 0.35 * exp(-vMirror.y * 5.0);
  gl_FragColor = vec4(uInk, 0.62 * exp(-vMirror.y * 0.9) * mix(0.35, 1.0, smoothstep(0.25, 0.7, ripple)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
}
