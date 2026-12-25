/*
 * Cara mamalia laut bergerak. Satu Swimmer = satu ekor lumba-lumba atau paus (bentuknya di cetacean.ts).
 * - Yang digerakkan hanya kepalanya; badan mengikuti jejak kepala. Jadi punggungnya ikut melengkung saat menyelam, berbelok,
 *   atau melompat, bukan patung kaku yang diputar
 * - Ekor mengayuh naik-turun (khas mamalia laut, bukan kiri-kanan seperti ikan): kecil di kepala, membesar ke ekor. Sirip
 *   ekor tertinggal sedikit di belakang ayunannya. Makin laju makin cepat kayuhannya, diselingi jeda meluncur
 * - Berbelok dengan memiringkan badan, lalu tegak lagi
 * - Dua cara jalan: `follow` untuk jalur yang sudah pasti (melompat, melintas), `chase` untuk mengejar tujuan yang bergerak
 */

import * as THREE from "three";
import { BODY_LEN, BONES, DOLPHIN, cetaceanMaterial, type BodyPlan, type SwimUniforms } from "@/components/ocean/cetacean";

export type Path = (t: number, out: THREE.Vector3) => THREE.Vector3;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Porsi menuju tujuan dalam dt detik; hasilnya sama di 30 maupun 120 fps */
const ease = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);

const Y = new THREE.Vector3(0, 1, 0);
/** Jarak antar titik jejak & jumlahnya (satuan badan): cukup untuk seluruh badan */
const STEP = 0.06;
const CRUMBS = 48;
/** Ruas yang menempel tepat di jejak (dada). Leher di depannya kaku, pinggang di belakangnya lentur */
const CHEST = 7;
const REACH = BODY_LEN / (BONES - 1);
/** Gelombang kayuhan: radian dari moncong ke ekor (±1,6 panjang badan per gelombang) */
const WAVE = 3.9;

/** Simpangan kayuhan di tiap ruas (satuan panjang badan) & kemiringannya: paling tenang di dada, terbesar di ekor */
const SWAY = Array.from({ length: BONES }, (_, i) => {
  const s = i / (BONES - 1);
  return { s, a: 0.018 - 0.075 * s + 0.155 * s * s, da: -0.075 + 0.31 * s, fluke: sstep(0.88, 1, s) };
});

export class Swimmer {
  readonly mesh: THREE.Mesh;
  readonly u: SwimUniforms;
  /** Ujung moncong */
  readonly head = new THREE.Vector3();
  /** Pangkal ekor */
  readonly tail = new THREE.Vector3();
  readonly dir = new THREE.Vector3(1, 0, 0);
  speed = 0;
  /** Badan sengaja dimiringkan sekian radian (paus memperlihatkan lehernya saat melintas) */
  lean = 0;

  private up = new THREE.Vector3(0, 1, 0);
  /** Punggung setelah dimiringkan */
  private back = new THREE.Vector3(0, 1, 0);
  private roll = 0;
  private yaw = 0;
  /** Kecepatan belok (radian/detik) saat mengejar */
  private turn = new THREE.Vector3();
  private trail: { p: THREE.Vector3; up: THREE.Vector3 }[] = [];
  private phase = Math.random() * 6.28;
  private amp = 0.6;
  /** Sisa kayuhan sebelum meluncur (radian); negatif = sedang meluncur, sekian detik lagi */
  private strokes = 12 + Math.random() * 14;
  private ts: THREE.Vector3[] = Array.from({ length: BONES }, () => new THREE.Vector3());
  private ps: THREE.Vector3[] = Array.from({ length: BONES }, () => new THREE.Vector3());

  constructor(
    geometry: THREE.BufferGeometry,
    readonly scale = 1,
    plan: BodyPlan = DOLPHIN,
  ) {
    const { material, uniforms } = cetaceanMaterial(plan);
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.scale.setScalar(scale);
    this.mesh.frustumCulled = false;
    this.u = uniforms;
  }

  /** Sudah ditempatkan di air */
  get placed() {
    return this.trail.length > 0;
  }

  get gliding() {
    return this.strokes < 0;
  }

  /** Mulai dari titik p menghadap `dir`, badan lurus */
  place(p: THREE.Vector3, dir: THREE.Vector3, speed = 2) {
    this.head.copy(p);
    if (dir.lengthSq() > 1e-10) this.dir.copy(dir).normalize();
    this.up.copy(Y).addScaledVector(this.dir, -this.dir.y);
    if (this.up.lengthSq() < 1e-4) this.up.set(0, 0, 1);
    this.back.copy(this.up.normalize());
    this.roll = this.yaw = 0;
    this.turn.set(0, 0, 0);
    this.speed = speed;
    this.trail = Array.from({ length: CRUMBS }, (_, i) => ({
      p: p.clone().addScaledVector(this.dir, -i * STEP * this.scale),
      up: this.up.clone(),
    }));
  }

  /** Mulai di tengah jalur dengan badan yang sudah melengkung mengikutinya */
  enter(path: Path, t: number) {
    const dt = 0.03 * Math.max(1, this.scale); // yang besar butuh jejak lebih panjang untuk seluruh badannya
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    this.trail = [];
    for (let k = -45; k <= 0; k++) {
      path(t + k * dt, a);
      if (this.trail.length && a.distanceTo(this.head) < this.scale) this.moveTo(a, dt);
      else this.place(a, path(t + (k + 0.5) * dt, b).sub(a));
    }
  }

  /** Geser seluruh badan & jejaknya naik/turun tanpa mengubah sikapnya */
  shift(dy: number) {
    this.head.y += dy;
    for (const crumb of this.trail) crumb.p.y += dy;
  }

  /** Ikuti jalur yang sudah pasti. Jalurnya boleh meloncat ke tempat lain (putaran baru) */
  follow(path: Path, t: number, dt: number) {
    const p = path(t, new THREE.Vector3());
    if (!this.trail.length || p.distanceTo(this.head) > 1.5 * this.scale) this.enter(path, t);
    else this.moveTo(p, dt);
  }

  /**
   * Kejar titik yang bergerak, dengan belokan selebar kemampuan badannya. Makin tertinggal makin laju. `rush` = laju
   * tambahan supaya bisa mengimbangi tujuan yang sedang menjauh (m/s).
   */
  chase(goal: THREE.Vector3, dt: number, rush = 0, cruise = 2, max = 12) {
    const want = goal.clone().sub(this.head);
    const far = want.length();
    want.divideScalar(Math.max(far, 1e-4));
    const facing = this.dir.dot(want);
    // Melaju saat mengayuh, melambat saat meluncur, dan mengerem kalau tujuannya di belakang supaya beloknya tidak melebar
    const swift = cruise * (this.gliding ? 0.8 : 1.1) + rush + Math.max(0, far - 4) * 1.2;
    const pace = clamp(swift * (0.55 + 0.45 * clamp(facing * 1.4)), cruise * 0.7, max);
    const speed = this.speed + clamp(pace - this.speed, -dt * 16, dt * (7 + rush));
    const axis = new THREE.Vector3().crossVectors(this.dir, want);
    const angle = Math.atan2(axis.length(), facing);
    if (axis.lengthSq() < 1e-6) axis.copy(this.up);
    axis.normalize().multiplyScalar(Math.min(angle * 1.5, 0.75 + speed * 0.16));
    this.turn.lerp(axis, ease(dt, 2.4));
    const w = this.turn.length();
    const dir = this.dir.clone();
    if (w > 1e-4) dir.applyAxisAngle(axis.copy(this.turn).divideScalar(w), w * dt);
    this.moveTo(this.head.clone().addScaledVector(dir, speed * dt), dt);
    this.speed = speed;
  }

  private moveTo(p: THREE.Vector3, dt: number) {
    const v = p.clone().sub(this.head);
    const dist = v.length();
    if (dt > 0) this.speed += (dist / dt - this.speed) * ease(dt, 8);
    if (dist > 1e-5 && dt > 0) {
      v.divideScalar(dist);
      const yaw = new THREE.Vector3().crossVectors(this.dir, v).dot(this.up) / dt;
      this.yaw += (clamp(yaw, -3, 3) - this.yaw) * ease(dt, 5);
      this.dir.copy(v);
      // Punggung dibawa sepanjang jalur, jadi tidak terbalik mendadak saat ia berenang tegak lurus, lalu perlahan tegak lagi
      this.up.addScaledVector(v, -this.up.dot(v)).normalize();
      const level = Y.clone().addScaledVector(v, -v.y);
      if (level.lengthSq() > 0.02) {
        level.normalize();
        const lean = Math.atan2(new THREE.Vector3().crossVectors(this.up, level).dot(v), this.up.dot(level));
        this.up.applyAxisAngle(v, lean * ease(dt, 3 * (1 - v.y * v.y)));
      }
    }
    this.head.copy(p);
    this.roll += (clamp(-this.yaw * 0.95, -1.05, 1.05) - this.roll) * ease(dt, 3);
    this.back.copy(this.up).applyAxisAngle(this.dir, this.roll + this.lean);

    const step = STEP * this.scale;
    for (let gap = p.distanceTo(this.trail[0].p); gap >= step; gap -= step) {
      const crumb = this.trail.pop()!;
      crumb.p.copy(this.trail[0].p).lerp(p, step / gap);
      crumb.up.copy(this.back);
      this.trail.unshift(crumb);
    }
  }

  /** Titik di jejak sejauh d (m) di belakang kepala; negatif = di depannya */
  private trailAt(d: number, p: THREE.Vector3, up?: THREE.Vector3) {
    const { trail, head } = this;
    if (d <= 0) {
      up?.copy(this.back);
      return p.copy(head).addScaledVector(this.dir, -d);
    }
    const first = head.distanceTo(trail[0].p);
    if (d < first) {
      up?.copy(this.back).lerp(trail[0].up, d / first);
      return p.copy(head).lerp(trail[0].p, d / first);
    }
    const f = Math.min((d - first) / (STEP * this.scale), CRUMBS - 1.001);
    const i = Math.floor(f);
    up?.copy(trail[i].up).lerp(trail[i + 1].up, f - i);
    return p.copy(trail[i].p).lerp(trail[i + 1].p, f - i);
  }

  /**
   * Bentuk badan pada saat ini. `effort`: 0 = meluncur, 1 = berenang biasa, >1 = mengerahkan tenaga (tanpa jeda meluncur).
   * `limber`: seberapa penuh badan mengikuti lengkung jalurnya (di udara ia lebih kaku).
   */
  pose(dt: number, t: number, effort = 1, limber = 1) {
    const { u, scale, ts, ps } = this;
    // ---------------- irama kayuhan
    const hz = Math.min(0.24 + (0.46 * this.speed) / scale, 2.7) / Math.sqrt(scale);
    const gliding = this.gliding && effort < 1.2;
    const turn = dt * hz * 6.283 * (gliding ? 0.5 : 1);
    this.phase += turn;
    if (this.strokes > 0) {
      this.strokes -= turn;
      if (this.strokes <= 0) this.strokes = -(0.8 + Math.random() * 1.1) * Math.sqrt(scale);
    } else if ((this.strokes += dt) >= 0) this.strokes = (2 + Math.floor(Math.random() * 4)) * 6.283;
    this.amp += (effort * (gliding ? 0.14 : 1) - this.amp) * ease(dt, 2.8);
    const { phase, amp } = this;

    // ---------------- tulang punggung: arah tiap ruas = arah jejak + ayunan kayuhan
    const len = BODY_LEN * scale;
    const e = 0.13 * scale;
    const side = new THREE.Vector3();
    const up = new THREE.Vector3();
    const a = new THREE.Vector3();
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const last = new THREE.Quaternion();
    const chest = SWAY[CHEST].s;
    for (let i = 0; i < BONES; i++) {
      const { s, a: size, da, fluke } = SWAY[i];
      const d = (chest + (s - chest) * (s < chest ? 0.5 : 0.88) * limber) * len;
      this.trailAt(d, a, up);
      const fwd = this.trailAt(d - e, ts[i]).sub(this.trailAt(d + e, a));
      if (fwd.lengthSq() < 1e-10) fwd.copy(this.dir);
      fwd.normalize();
      side.crossVectors(up, fwd).normalize();
      up.crossVectors(fwd, side);
      const w = phase - WAVE * s;
      const slope = amp * (da * Math.sin(w) - WAVE * size * Math.cos(w) - 0.34 * fluke * Math.cos(phase - WAVE - 0.5));
      fwd.addScaledVector(up, -slope).normalize();
      up.crossVectors(fwd, side);
      q.setFromRotationMatrix(m.makeBasis(side, up, fwd));
      if (i && q.dot(last) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      last.copy(q);
      q.toArray(u.uTurn.value, i * 4);
      if (i === CHEST) this.trailAt(chest * len, ps[i]).addScaledVector(up, amp * size * len * Math.sin(w));
    }
    // Rangkai dari dada ke depan & ke belakang: panjang badan selalu tetap
    for (let i = CHEST + 1; i < BONES; i++) ps[i].copy(ps[i - 1]).addScaledVector(a.addVectors(ts[i - 1], ts[i]).normalize(), -REACH * scale);
    for (let i = CHEST - 1; i >= 0; i--) ps[i].copy(ps[i + 1]).addScaledVector(a.addVectors(ts[i], ts[i + 1]).normalize(), REACH * scale);
    this.mesh.position.copy(ps[CHEST]);
    ps.forEach((p, i) => a.copy(p).sub(ps[CHEST]).divideScalar(scale).toArray(u.uBone.value, i * 3));
    this.tail.copy(ps[BONES - 1]);

    // ---------------- sirip
    u.uFlex.value = -0.06 * amp * Math.cos(phase - WAVE - 0.3);
    const paddle = 0.07 * Math.sin(phase * 0.5) + (gliding ? 0.14 : 0) - 0.16 * sstep(3, 7, this.speed / scale);
    const f = u.uFlap.value;
    f.x += (paddle + this.roll * 0.3 - f.x) * ease(dt, 3);
    f.y += (paddle - this.roll * 0.3 - f.y) * ease(dt, 3);
    u.uTime.value = t;
  }
}
