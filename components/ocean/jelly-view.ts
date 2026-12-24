/*
 * Kanvas kecil transparan berisi satu ubur-ubur, untuk ubur-ubur SEA AI yang berenang di atas isi halaman
 * (free-jelly.tsx). Kameranya selalu mengikuti badannya, jadi kanvas cukup sebesar ubur-uburnya dan yang berpindah di
 * layar hanya elemen kanvas itu. Satuan dunia: 1 = jari-jari lonceng.
 */

import * as THREE from "three";
import { Jelly, SEA_AI_LOOK, jellyGeometry } from "@/components/ocean/jelly";

const FOV = 30;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
/** Setengah sisi kanvas (dalam jari-jari lonceng): cukup untuk ekor yang terjulur ke arah mana pun */
const REACH = 4.7;

export type JellyPose = {
  /** Pusat lonceng di layar (px); dipakai untuk menyeret ekornya di air */
  x: number;
  y: number;
  tilt: number;
  phase: number;
  /** 1 = ukuran asli; mengecil saat masuk ke kepala jendela chat */
  scale: number;
  /** 0..1 lebih terang (disentuh kursor, atau SEA AI sedang menjawab) */
  excite: number;
  fade: number;
};

export class JellyView {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 1, 1, 200);
  private geometry: THREE.BufferGeometry;
  private body: Jelly;
  private placed = false;

  /** `r` = jari-jari lonceng di layar (px) */
  constructor(
    canvas: HTMLCanvasElement,
    private r: number,
    mobile: boolean,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    this.renderer.setClearColor(0x000000, 0);
    this.geometry = jellyGeometry(mobile ? "low" : "high");
    this.body = new Jelly(this.geometry, SEA_AI_LOOK, 1);
    this.scene.add(this.body.mesh);
    this.resize();
    this.renderer.compile(this.scene, this.camera);
  }

  resize() {
    const side = Math.ceil(2 * REACH * this.r);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(side, side);
    this.body.u.uPx.value = (2 * TAN) / this.renderer.domElement.height;
  }

  draw(dt: number, t: number, pose: JellyPose) {
    const { body, camera } = this;
    // Condong sedikit ke arah/menjauhi pengunjung, supaya kubahnya sesekali terlihat dari atas dan dari bawah
    const nod = 0.12 + 0.2 * Math.sin(t * 0.33);
    body.pos.set(pose.x / this.r, -pose.y / this.r, 0);
    body.axis.set(Math.sin(pose.tilt) * Math.cos(nod), Math.cos(pose.tilt) * Math.cos(nod), Math.sin(nod));
    body.phase = pose.phase;
    body.spin += dt * 0.1;
    if (!this.placed) {
      this.placed = true;
      body.straighten();
    }
    body.update(dt, t);
    body.u.uExcite.value = pose.excite;
    body.u.uFade.value = pose.fade;
    camera.position.set(body.pos.x, body.pos.y, REACH / TAN / pose.scale);
    this.renderer.render(this.scene, camera);
  }

  /** Muncul di tempat baru tanpa menyeret ekornya dari tempat lama */
  replace() {
    this.placed = false;
  }

  dispose() {
    this.body.dispose();
    this.geometry.dispose();
    this.renderer.dispose();
  }
}
