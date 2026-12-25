/*
 * Pemetaan scroll → posisi penyelaman. Dipakai bersama oleh adegan 3D (ocean-scene.ts) dan pengukur kedalaman
 * (depth-gauge.tsx) supaya angka meter di layar selalu cocok dengan apa yang terlihat di laut.
 *
 * Homepage = menyelam sampai titik terdalam Palung Mariana:
 *   hero     0 → 0,55 layar : kamera di atas air, turun pelan dari 1,9 ke 0,9
 *   menyelam 0,55 → 1 layar : kamera menembus permukaan (0,9 → −3)
 *   laut     sisa halaman   : turun linear sampai dasar palung (−160) di akhir halaman
 *
 * Halaman lain langsung di dalam air, masing-masing mulai di kedalamannya sendiri (diveStart), turun dengan laju
 * tetap per layar, dan berakhir di dasar lautnya sendiri yang lebih dangkal dari palung. Halaman pendek = laut lebih dangkal.
 */

export const SEABED_Y = -163;
export const BOTTOM_Y = -160;
/** Bibir palung = dataran abisal di kedalaman 6.000 m; di bawahnya zona hadal */
export const RIM_Y = -119;
/** Titik terdalam Palung Mariana (Challenger Deep), dalam meter */
export const MAX_METERS = 10935;

/** Homepage: sudah digulir sekian layar saat kamera tepat di permukaan air (camY = 0). Sebelum itu masih di udara */
export const SURFACE_AT = 0.69;
/** Lama kamera berenang ke halaman baru (detik) */
export const TRAVEL = 1.7;

/** Ketinggian kamera di hero homepage, di atas air */
export const AIR_Y = 1.9;
/** Ketinggian kamera saat baru masuk air */
const TOP_Y = -3;
/** Halaman selain homepage: turun sekian satuan per satu tinggi layar scroll, paling jauh SPAN di bawah titik mulainya */
const RATE = 13;
const SPAN = 80;
/** Kamera mulai menunduk & kabut menebal pada jarak ini dari dasar laut */
const NEAR = 22;

export type DiveState = {
  /** Ketinggian kamera di dunia 3D (y), positif = di atas air */
  camY: number;
  /** 0 di hero → 1 saat kamera sudah di bawah air */
  hero: number;
  /** 0..1 kedalaman (0 = baru masuk, 1 = dasar palung) */
  depth: number;
  /** Kedalaman yang ditampilkan, dalam meter */
  meters: number;
  /** 0..1 perjalanan dari kedalaman awal sampai dasar halaman ini */
  run: number;
  /** 0..1 kedekatan ke dasar laut halaman ini (1 = akhir halaman) */
  near: number;
  /** Ketinggian dasar laut halaman ini (y) */
  floor: number;
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (t: number) => t * t * (3 - 2 * t);

/** Kedalaman awal halaman (y) menurut path tanpa prefix bahasa; null = homepage, mulai di atas air */
export function diveStart(path: string): number | null {
  if (path === "/") return null;
  if (path.startsWith("/blog")) return -34; // zona senja: gelap & tenang untuk membaca, paus melintas
  if (path.startsWith("/activities")) return -13; // di tengah kawanan ikan
  return -6; // proyek: tepat di bawah permukaan, bersama lumba-lumba
}

/** Kedalaman 0..1 dari ketinggian kamera */
export const depthAt = (camY: number) => clamp((TOP_Y - camY) / (TOP_Y - BOTTOM_Y));
/**
 * Kedalaman (meter) pada ketinggian y. Tidak linear: zona dangkal terasa lebih lama (section awal), lalu turun cepat ke zona
 * dalam
 */
export const metersAt = (y: number) => (y > TOP_Y ? Math.max(0, -y) * 4 : 12 + (MAX_METERS - 12) * depthAt(y) ** 2);
/** Kebalikan dari `metersAt` di bawah 12 m */
export const heightAt = (meters: number) => TOP_Y - (TOP_Y - BOTTOM_Y) * Math.sqrt(Math.max(0, meters - 12) / (MAX_METERS - 12));

/** Ketinggian kamera di awal & akhir bagian bawah air sebuah halaman */
export function diveRange(vh: number, maxScroll: number, start: number | null): [number, number] {
  if (start === null) return [TOP_Y, BOTTOM_Y];
  return [start, Math.max(BOTTOM_Y, start - Math.min(SPAN, (RATE * maxScroll) / vh))];
}

export function diveState(scrollY: number, vh: number, maxScroll: number, start: number | null = null): DiveState {
  const [top, end] = diveRange(vh, maxScroll, start);
  const home = start === null;
  const floor = end - (BOTTOM_Y - SEABED_Y);
  const heroEnd = vh * 0.55;
  if (home && scrollY <= vh) {
    const air = { depth: 0, run: 0, near: 0, floor };
    if (scrollY <= heroEnd) {
      const k = clamp(scrollY / heroEnd);
      return { ...air, camY: AIR_Y - k, hero: k * 0.4, meters: 0 };
    }
    const k = smooth(clamp((scrollY - heroEnd) / (vh - heroEnd)));
    const camY = 0.9 - k * 3.9;
    return { ...air, camY, hero: 0.4 + k * 0.6, meters: metersAt(camY) };
  }
  const from = home ? vh : 0;
  const run = clamp((scrollY - from) / Math.max(1, maxScroll - from));
  const camY = top + (end - top) * run;
  return {
    camY,
    hero: 1,
    depth: depthAt(camY),
    meters: metersAt(camY),
    // Halaman yang tidak bisa digulir (404) sudah berada di dasarnya
    run: top - end > 0.5 ? run : 1,
    near: clamp(1 - (camY - end) / NEAR),
    floor,
  };
}

/** Campuran dua keadaan (perjalanan kamera saat pindah halaman) */
export function mixDive(a: DiveState, b: DiveState, t: number): DiveState {
  const m = (k: keyof DiveState) => a[k] + (b[k] - a[k]) * t;
  return { camY: m("camY"), hero: m("hero"), depth: m("depth"), meters: m("meters"), run: m("run"), near: m("near"), floor: m("floor") };
}

/** Keadaan kamera di adegan pembuka (ascent.ts), naik di ketinggian y. Di atas air ia menyatu dengan keadaan halaman (`goal`) */
export function riseState(y: number, goal: DiveState): DiveState {
  const out = smooth(clamp((y - TOP_Y) / (AIR_Y - TOP_Y)));
  const under = { camY: y, hero: 1, depth: depthAt(y), meters: metersAt(y), run: 0, near: 0, floor: SEABED_Y };
  return { ...mixDive(under, goal, out), camY: y + (goal.camY - AIR_Y) * out };
}

/** Zona laut & batas atasnya (meter), dari yang terdalam. Batasnya mengikuti pembagian oseanografi yang umum dipakai */
const ZONES = [
  ["trench", 10500], // dasar Palung Mariana
  ["hadal", 6000],
  ["abyssal", 4000],
  ["bathyal", 1000],
  ["twilight", 200],
  ["sunlight", 1],
  ["surface", -Infinity],
] as const;
export type Zone = (typeof ZONES)[number][0];

export const zoneFor = (meters: number): Zone => ZONES.find(([, top]) => meters >= top)![0];
/** Batas zona yang ditandai di pengukur (meter) */
export const ZONE_MARKS = [200, 1000, 4000, 6000];

/** Sisa cahaya matahari/bulan sekian m adegan di bawah permukaan: habis di zona batial (1.000 m), seperti laut sungguhan */
export const sunAt = (depth: number) => Math.exp(-((depth / 30) ** 2));

/**
 * Warna badan air (linear, sebelum tone mapping) menurut kedalaman dan arah pandang.
 * Harus sama persis dengan `underBase` di ocean-shader.ts karena dipakai sebagai warna kabut objek 3D.
 */
export function underBase(depth: number, day: number, up = 0): [number, number, number] {
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const deep = [0.0003, 0.0018, 0.0055];
  const mid = [mix(0.001, 0.002, day), mix(0.0065, 0.024, day), mix(0.016, 0.062, day)];
  const shallow = [mix(0.002, 0.008, day), mix(0.012, 0.09, day), mix(0.026, 0.17, day)];
  const e1 = sunAt(depth);
  const e2 = Math.exp(-depth * 0.07);
  const g = mix(0.45, 1.9, smooth(clamp((up + 0.9) / 1.8)));
  return [0, 1, 2].map((i) => (deep[i] + (mid[i] - deep[i]) * e1 + (shallow[i] - mid[i]) * e2) * g) as [number, number, number];
}
