/*
 * Jalur moncong lumba-lumba di hero, dalam satu putaran (SHOW detik): muncul bernapas dengan punggung melengkung di atas air,
 * menghilang, lalu melompat. Putaran berikutnya dari arah sebaliknya.
 * - Lompatannya mengikuti gravitasi: melambat ke puncak, lalu jatuh makin cepat, bukan bergerak rata
 * - Cukup tegak supaya muat di ruang kosong di samping judul (layar lebar) dan tidak keluar layar HP
 * - Jalurnya sedikit mendekat ke kamera supaya wajah & badannya terlihat dari depan-samping
 * - Di antara dua adegan jalurnya meloncat ke tempat lain; saat itu seluruh badannya sudah jauh di bawah air
 */

import type { Vector3 } from "three";

export const SHOW = 9.2;

const G = 9.8;
/** Laju naik saat menembus permukaan (m/s): moncongnya mencapai ±2,4 m di atas air */
const RISE = 6.8;
/** Laju mendatar di udara (m/s) */
const PACE = 2.6;
/** Lama di udara */
const AIR = (2 * RISE) / G;
/** Jarak dari tengah lompatan ke titik ia keluar & masuk air */
export const REACH = (PACE * AIR) / 2;
/** Detik (dalam satu putaran) saat punggungnya di puncak napas, dan saat ia keluar dari air */
const BREATH_AT = 2;
const LEAP_AT = 5.7;
/** Detik saat ia di puncak lompatan */
export const APEX = LEAP_AT + AIR / 2;

/** Jarak & ketinggian, k detik dari puncak napas */
function breathe(k: number) {
  const x = 2.1 * k;
  return { x, y: 0.05 - 1.3 * (1 - Math.exp(-(x * x) / 7)) };
}

/** Jarak & ketinggian, k detik dari saat moncong keluar air */
function leap(k: number) {
  if (k < 0) {
    // Ancang-ancang: menukik dangkal, lalu melesat naik sambil menambah laju
    const run = Math.max(k, -0.9);
    const start = 2.4;
    const x = PACE * run + (((PACE - start) / 0.9) * run * run) / 2 + start * (k - run);
    const climb = Math.max(k, -RISE / 10.4);
    return { x, y: RISE * climb + 5.2 * climb * climb };
  }
  if (k < AIR) return { x: PACE * k, y: RISE * k - (G / 2) * k * k };
  // Masuk air: laju turunnya diredam sampai mendatar di kedalaman ±2,5 m
  const d = k - AIR;
  const sink = Math.min(d, RISE / 8);
  const slow = Math.min(d, 1);
  return { x: PACE * (AIR + slow) - ((PACE - 2) * slow * slow) / 2 + 2 * (d - slow), y: -RISE * sink + 4 * sink * sink };
}

/** `at` = tengah lompatan */
export function heroPath(t: number, at: Vector3, out: Vector3) {
  const round = Math.floor(t / SHOW);
  const u = t - round * SHOW;
  const dir = round % 2 === 0 ? 1 : -1;
  const show = u < (BREATH_AT + LEAP_AT) / 2 + 0.35;
  const p = show ? breathe(u - BREATH_AT) : leap(u - LEAP_AT);
  const x = p.x - (show ? 0.8 : REACH);
  return out.set(at.x + dir * x, p.y, at.z + x * 0.26);
}
