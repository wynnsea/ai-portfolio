/*
 * Kawanan ubur-ubur liar di laut dalam (dipakai ocean-scene.ts). Jenis, ukuran, dan tempatnya diacak tiap kunjungan.
 * - Mereka tinggal di sisi kiri & kanan layar (yang besar paling pinggir) supaya teks di tengah tetap nyaman dibaca
 * - Cara berenangnya seperti ubur-ubur asli: mendorong dengan denyut, meluncur, lalu tenggelam pelan
 * - Hanya yang dekat kamera yang digerakkan & digambar
 */

import * as THREE from "three";
import { JELLY_LOOKS, Jelly, jellyGeometry } from "@/components/ocean/jelly";

/** Jarak naik-turun dari kamera (m adegan) yang masih mungkin terlihat, termasuk ekor panjangnya */
const REACH = 13;

type Wild = {
  body: Jelly;
  home: THREE.Vector3;
  vel: THREE.Vector3;
  /** Jarak dari kamera, dan letak mendatar dari tengah (0) ke tepi layar (±1) */
  dist: number;
  across: number;
  seed: number;
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export class JellyBloom {
  readonly group = new THREE.Group();
  private wild: Wild[] = [];
  private last = -1;
  private goal = new THREE.Vector3();
  private aim = new THREE.Vector3();

  constructor(count: number, yTop: number, yBottom: number, mobile: boolean) {
    const low = jellyGeometry("low");
    const high = mobile ? low : jellyGeometry("high");
    // Jenis dikocok lalu dibagikan berurutan, jadi yang bertetangga selalu berbeda
    const looks = JELLY_LOOKS.map((look) => ({ look, k: Math.random() })).sort((a, b) => a.k - b.k);
    for (let i = 0; i < count; i++) {
      // Berselang-seling kiri-kanan; tiap ekor ketiga berenang dekat kamera, sisanya samar di kejauhan
      const near = i % 3 === 0;
      const dist = near ? 8 + Math.random() * 2.5 : 12.5 + Math.random() * 8;
      const radius = (0.46 + Math.random() * 0.26) * (window.innerWidth / window.innerHeight < 0.8 ? 0.65 : 1);
      const body = new Jelly(near ? high : low, looks[i % looks.length].look, radius);
      body.u.uFog.value = 0.055;
      // Yang dekat sedikit diredupkan supaya tulisan kecil di atasnya tetap terbaca
      body.u.uGlow.value = near ? 0.76 : 1.05;
      body.mesh.renderOrder = -dist; // digambar dari yang terjauh (semuanya tembus pandang)
      body.mesh.visible = false;
      body.axis.set((Math.random() - 0.5) * 1.1, 1, (Math.random() - 0.5) * 0.7).normalize();
      const y = yTop + (yBottom - yTop) * ((i + 0.15 + Math.random() * 0.7) / count);
      body.pos.set(0, y, 0);
      body.straighten();
      const across = (i % 2 ? 1 : -1) * (near ? 0.74 + Math.random() * 0.28 : 0.42 + Math.random() * 0.53);
      this.wild.push({ body, home: new THREE.Vector3(0, y, 0), vel: new THREE.Vector3(), dist, across, seed: Math.random() * 60 });
      this.group.add(body.mesh);
    }
  }

  /** `half`: setengah lebar layar pada jarak 1; `px`: ukuran satu piksel pada jarak 1; `camZ`: kamera di bawah air */
  resize(half: number, px: number, camZ: number) {
    for (const w of this.wild) {
      const x = w.across * half * w.dist;
      const z = camZ - w.dist;
      w.body.shift(x - w.home.x, 0, z - w.home.z);
      w.home.set(x, w.home.y, z);
      w.body.u.uPx.value = px;
    }
  }

  update(t: number, camY: number) {
    // Langkah diambil dari selisih waktu: saat reduced motion `t` tetap, jadi semuanya diam
    const dt = this.last < 0 ? 0 : clamp(t - this.last, 0, 0.05);
    this.last = t;
    for (const { body, home, vel, seed } of this.wild) {
      body.mesh.visible = Math.abs(home.y - camY) < REACH;
      if (!body.mesh.visible) continue;
      const { pos, axis, radius } = body;
      // Berputar-putar lambat di sekitar rumahnya
      this.goal.set(home.x + Math.sin(t * 0.06 + seed) * 1.3, home.y + Math.sin(t * 0.047 + seed * 2) * 1.5, home.z + Math.cos(t * 0.052 + seed) * 0.9);
      const dx = clamp((this.goal.x - pos.x) * 0.7, -0.9, 0.9);
      const dy = clamp(this.goal.y - pos.y, -1, 1);
      // Condong ke tujuan, tidak pernah menukik: untuk turun ia cukup berdenyut lebih lemah dan tenggelam
      this.aim.set(dx + Math.sin(t * 0.21 + seed) * 0.16, 1, clamp((this.goal.z - pos.z) * 0.5, -0.5, 0.5)).normalize();
      axis.lerp(this.aim, 1 - Math.exp(-dt * 0.5)).normalize();
      const effort = 0.45 + 0.38 * dy;
      body.phase += dt * (0.27 + 0.2 * effort);
      body.spin += dt * 0.05;
      vel.addScaledVector(axis, body.thrust * effort * 6 * radius * dt);
      vel.y -= 0.36 * radius * dt;
      vel.multiplyScalar(Math.exp(-dt));
      pos.addScaledVector(vel, dt);
      body.update(dt, t);
    }
  }
}
