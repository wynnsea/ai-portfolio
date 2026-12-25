/*
 * Laut di bawah jangkauan cahaya: penghuni zona senja sampai dasar Palung Mariana, beserta dasar lautnya. Dibuat belakangan
 * (OceanScene.finish): di homepage pengunjung baru sampai ke sini setelah beberapa layar, jadi permukaan laut tidak perlu
 * menunggunya. Yang di luar zona kamera tidak digerakkan & tidak digambar.
 *
 * Kedalamannya mengikuti tempat hidup aslinya (y adegan → meter, lihat dive.ts):
 *   −43          700 m           ikan lentera
 *   −50..−114    1.000–5.500 m   kawanan ubur-ubur, dua rantai siphonophore
 *   −101, −110   4.300–5.100 m   gurita dumbo
 *   −119         6.000 m         bibir palung dengan pena laut
 *   −122..−141   6.300–8.500 m   ikan siput Mariana
 *   −163         10.935 m        dasar palung: runtuhan batu, lentera batu, udang amphipoda
 */

import * as THREE from "three";
import { Amphipods, Dumbo, Siphonophore, Snailfish, dumboGeometry } from "@/components/ocean/deep-life";
import { RIM_Y } from "@/components/ocean/dive";
import { JellyBloom } from "@/components/ocean/jelly-bloom";
import { FishSchool } from "@/components/ocean/life";
import { Ground, Plain, Trench, grainTexture, type WaterUniforms } from "@/components/ocean/seabed";

/** Yang dilihat kamera pada bingkai ini */
export type View = {
  t: number;
  camY: number;
  camZ: number;
  /** Setengah lebar pandangan pada jarak 1 m */
  half: number;
  /** Tinggi benda 1 m pada jarak 1 m, dalam piksel kanvas */
  px: number;
  /** 0..1 terang lampu selam */
  lamp: number;
};

/** Tempat hewan di sisi layar: ketinggian, sisi kiri (−1) atau kanan (1), jarak dari kamera (m) */
type Berth = { y: number; side: number; far: number };

export class DeepSea {
  /** Semua kelompok benda, untuk disiapkan & dimasukkan ke adegan satu per satu */
  readonly things: THREE.Object3D[] = [];
  private lanternfish!: FishSchool;
  private bloom!: JellyBloom;
  private chains: (Berth & { it: Siphonophore })[] = [];
  private dumbos: (Berth & { it: Dumbo })[] = [];
  private snailfish!: Snailfish;
  private amphipods!: Amphipods;
  private trench!: Trench;
  private plain!: Plain;
  private ground!: Ground;
  private spot = new THREE.Vector3();

  /** Dibuat bertahap, sama seperti OceanScene.build. `half` = setengah lebar pandangan pada jarak 1 m */
  *build(mobile: boolean, water: WaterUniforms, camZ: number, half: number): Generator<true | undefined> {
    this.lanternfish = new FishSchool(mobile ? 40 : 90, 0x6f8fb0, 2.6, true);
    this.bloom = new JellyBloom(mobile ? 8 : 14, -50, -114, mobile);
    this.things.push(this.lanternfish.mesh, this.bloom.group);
    yield;
    this.chains.push({ y: -63, side: -1, far: 15, it: new Siphonophore(mobile ? 48 : 64) }, { y: -84, side: 1, far: 17, it: new Siphonophore(mobile ? 48 : 64) });
    const octopus = dumboGeometry();
    yield;
    this.dumbos.push({ y: -101, side: 1, far: 9.5, it: new Dumbo(octopus, 1.15) }, { y: -110.5, side: -1, far: 11.5, it: new Dumbo(octopus, 0.95) });
    this.things.push(...this.chains.map((c) => c.it.points), ...this.dumbos.map((d) => d.it.mesh));
    yield;
    this.snailfish = new Snailfish(mobile ? 4 : 7, -122, -141);
    this.amphipods = new Amphipods(mobile ? 14 : 26);
    this.things.push(this.snailfish.mesh);
    yield;
    const ground = (this.ground = new Ground(water, yield* grainTexture()));
    yield true;
    this.trench = new Trench(ground);
    yield* this.trench.build(camZ, half);
    this.amphipods.mesh.position.copy(this.trench.light);
    this.trench.group.add(this.amphipods.mesh);
    this.plain = new Plain(ground);
    yield* this.plain.build(camZ, half);
    this.things.push(this.trench.group, this.plain.group);
    this.things.forEach((o) => (o.visible = false));
  }

  resize({ half, px, camZ }: Pick<View, "half" | "px" | "camZ">) {
    this.bloom.resize(half, 1 / px, camZ);
    this.trench.fit(half);
    this.ground.write(half, camZ, window.innerHeight);
  }

  /** `floor`: dasar laut yang sedang dipakai, palung atau dataran pada ketinggian y tertentu, dengan atau tanpa tulisan di pasirnya */
  update(view: View, floor: { trench: boolean; y: number; written: boolean }) {
    const { t, camY, camZ, half, px, lamp } = view;
    const { lanternfish, snailfish, trench, plain } = this;

    lanternfish.mesh.visible = camY < -30 && camY > -57;
    if (lanternfish.mesh.visible) {
      lanternfish.center.set(4 + Math.sin(t * 0.04) * 2, -43, camZ - 13);
      lanternfish.update(t);
    }
    this.bloom.group.visible = camY < -36 && camY > -128;
    this.bloom.update(t, camY);
    for (const { it, y, side, far } of this.chains) {
      it.points.visible = Math.abs(camY - y) < 13;
      if (!it.points.visible) continue;
      it.points.position.set(side * half * far * 0.72, y, camZ - far);
      it.update(t, px);
    }
    for (const { it, y, side, far } of this.dumbos) {
      it.mesh.visible = Math.abs(camY - y) < 8;
      if (it.mesh.visible) it.update(t, this.spot.set(side * half * far * 0.68, y, camZ - far), lamp);
    }
    snailfish.mesh.visible = camY < -112 && camY > -152;
    if (snailfish.mesh.visible) snailfish.update(t, camZ, half, lamp);

    this.ground.uniforms.uWritten.value = floor.written ? 1 : 0;
    trench.group.visible = floor.trench && camY < RIM_Y + 45;
    if (trench.group.visible) {
      trench.update(t);
      this.amphipods.update(t);
    }
    plain.group.visible = !floor.trench && camY < floor.y + 45;
    if (plain.group.visible) {
      plain.group.position.y = floor.y;
      plain.update(t);
    }
  }
}
