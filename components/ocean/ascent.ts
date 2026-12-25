/*
 * Adegan pembuka homepage: kamera laut naik dari dasar Palung Mariana, melewati kegelapan, lalu menembus permukaan tepat di
 * pemandangan hero. preloader.tsx yang menjalankannya (layar gelap & angka meter); adegan laut membaca ketinggiannya tiap
 * bingkai, jadi angka dan lautnya selalu serempak.
 */

import { AIR_Y, BOTTOM_Y } from "@/components/ocean/dive";
import { wait } from "@/components/ocean/gpu";

export const ascent = {
  /** Ketinggian kamera (y) selama adegan pembuka; null = tidak sedang diputar */
  y: null as number | null,
  /** 0..1 persiapan laut 3D yang sudah selesai */
  loaded: 0,
};

/** Kamera menunggu laut 3D siap di sini (±870 m): cahaya matahari belum sampai, jadi layarnya memang masih gelap */
export const WAIT_Y = -47;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/**
 * Gerak naiknya. Selama gelap ia mengikuti kemajuan memuat; begitu lautnya siap ia melaju ke cahaya, lalu melambat menembus
 * permukaan. Lajunya berubah bertahap, jadi berangkat & berhentinya halus. Dihitung per bingkai: bingkai yang terlambat hanya
 * menunda, tidak membuatnya meloncat.
 */
export class Climb {
  y = BOTTOM_Y;
  private speed = 0;

  /** `hurry` > 1: pengunjung tidak mau menunggu */
  step(dt: number, ready: boolean, hurry = 1) {
    const { y } = this;
    const goal = BOTTOM_Y + (WAIT_Y - BOTTOM_Y) * ascent.loaded;
    // Tidak pernah benar-benar berhenti: angka yang merayap pelan menandakan halamannya masih memuat
    const want = ready ? Math.min(45 + 75 * clamp((-55 - y) / 35), 3.2 * (AIR_Y - y)) * hurry : clamp(6 * (goal - y), 0.8, 110);
    this.speed += clamp(want - this.speed, -260 * dt, 160 * hurry * dt);
    this.y = Math.min(ready ? AIR_Y : WAIT_Y, y + this.speed * dt);
    return this.y;
  }
}

/** Menunggu adegan pembuka selesai dan heronya tenang, sebelum pekerjaan kartu grafis yang bisa membuat layar tersendat */
export async function afterAscent(rest: number) {
  if (ascent.y === null) return;
  while (ascent.y !== null) await wait(150);
  await wait(rest);
}
