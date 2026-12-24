/*
 * Ubur-ubur: satu model untuk semua, dari ubur-ubur liar di laut dalam (ocean-scene.ts) sampai ubur-ubur SEA AI yang
 * berenang bebas di layar (free-jelly.tsx).
 *
 * Semua bentuk dihitung di vertex shader dari koordinat (u, v) tiap bagian, jadi satu geometri dipakai bersama dan tiap
 * ekor cukup punya uniform sendiri (jenis, warna, denyut). Bagiannya:
 *   lonceng luar & dalam   kubah tembus pandang: tepi menyala, garis rusuk, bintik, bibir bergelombang
 *   lengan mulut           pita berumbai seperti renda, melilit dan meruncing
 *   tentakel               benang tipis yang selalu menghadap kamera
 *   inti & halo            cahaya di dalam kubah dan pendar di sekelilingnya
 *
 * Lengan & tentakel mengikuti "tulang belakang" (rantai titik yang terseret di air), jadi saat ubur-ubur berbelok
 * ekornya masih mengikuti jalur lama, seperti aslinya.
 */

import * as THREE from "three";

/** Jumlah titik tulang belakang; harus sama dengan NODES di shader */
const NODES = 12;

const PART = { halo: 0, tentacle: 1, arm: 2, inner: 3, core: 4, bell: 5 } as const;

const VERT = /* glsl */ `
#define TAU 6.28318530718
#define NODES ${NODES}
// position = (u, v, bagian); aRand = (nomor lengan/tentakel, acak, acak, acak)
attribute vec4 aRand;
uniform float uTime, uPhase, uSeed, uR, uPx, uSpan, uLobes, uTwist, uFog;
uniform vec4 uShape;  // tinggi kubah, kelengkungan, panjang lengan, panjang tentakel (satuan: jari-jari lonceng)
uniform vec4 uFrill;  // lebar lengan, tinggi rumbai, jumlah rumbai, sebaran lengan
uniform vec3 uCount;  // jumlah pita lengan, jumlah tentakel, 1 = pita berpasangan menyilang (lengan tebal)
uniform mat3 uBasis;  // kanan, sumbu (atas), depan
uniform vec3 uCenter;
uniform vec3 uSpine[NODES];
uniform vec3 uSide[NODES];
varying vec3 vUvP;
varying vec3 vN;
varying vec3 vView;
varying vec4 vRand;
varying float vFade;

// Satu denyut: mengerut cepat, mengembang pelan, lalu meluncur. Makin jauh dari puncak kubah, makin terlambat.
float squeeze(float delay) {
  float p = fract(uPhase - delay);
  return smoothstep(0.0, 0.2, p) * (1.0 - smoothstep(0.24, 0.86, p));
}

vec3 bell(float u, float v, float inner, float delay) {
  float a = u * TAU;
  float c = squeeze(v * 0.12 + delay);
  float th = v * mix(1.76, 1.56, inner);
  float rho = pow(max(sin(th), 0.0), uShape.y);
  float y = cos(th) * uShape.x;
  float low = smoothstep(0.25, 1.0, v);
  float edge = smoothstep(0.78, 1.0, v);
  rho *= 1.0 - 0.25 * c * low + 0.07 * (1.0 - c) * edge;
  y = y * (1.0 + 0.16 * c) - 0.07 * c * low;
  // Bibir berlekuk mengikuti rusuk, dan badan yang tidak bulat sempurna
  float lap = cos(a * uLobes);
  rho *= 1.0 + 0.014 * lap * sin(v * 3.1) + 0.022 * lap * edge;
  y -= 0.034 * (0.5 + 0.5 * lap) * edge;
  rho *= 1.0 + (0.026 * sin(a * 2.0 + uTime * 0.6 + uSeed) + 0.018 * sin(a * 3.0 - uTime * 0.43 + uSeed * 2.0)) * v;
  if (inner > 0.5) { rho *= 0.82; y = y * 0.74 - 0.02; }
  return vec3(cos(a) * rho, y, sin(a) * rho);
}

// Kurva halus (Catmull-Rom) lewat titik tulang belakang; d = jarak dari lonceng
void spineAt(float d, out vec3 P, out vec3 T, out vec3 N) {
  float x = clamp(d / uSpan, 0.0, 1.0) * float(NODES - 1);
  int i = int(min(floor(x), float(NODES - 2)));
  float f = x - float(i);
  vec3 p1 = uSpine[i], p2 = uSpine[i + 1];
  vec3 m1 = 0.5 * (p2 - uSpine[max(i - 1, 0)]);
  vec3 m2 = 0.5 * (uSpine[min(i + 2, NODES - 1)] - p1);
  float f2 = f * f, f3 = f2 * f;
  P = p1 * (2.0 * f3 - 3.0 * f2 + 1.0) + m1 * (f3 - 2.0 * f2 + f) + p2 * (3.0 * f2 - 2.0 * f3) + m2 * (f3 - f2);
  T = normalize(p1 * (6.0 * f2 - 6.0 * f) + m1 * (3.0 * f2 - 4.0 * f + 1.0) + p2 * (6.0 * f - 6.0 * f2) + m2 * (3.0 * f2 - 2.0 * f));
  N = mix(uSide[i], uSide[i + 1], f);
  N = normalize(N - T * dot(N, T));
}

vec3 arm(float w, float s, vec4 r) {
  vec3 P, T, N;
  if (uCount.z < 0.5) r.yzw = fract(r.yzw + mod(r.x, 2.0) * vec3(0.37, 0.61, 0.53));
  spineAt(s * uShape.z * uR, P, T, N);
  vec3 B = cross(T, N);
  // Dua pita sepasang berbagi garis tengah (bilangan acak yang sama) dan saling menyilang
  float cross_ = uCount.z * mod(r.x, 2.0);
  float ang = TAU * (r.x - cross_ + 0.4 * (r.y - 0.5)) / uCount.x + uSeed;
  float rad = uR * (0.08 + uFrill.w * pow(s, 0.8)) * (1.0 - 0.32 * squeeze(0.16 + s * 0.55));
  vec3 p = P + (N * cos(ang) + B * sin(ang)) * rad;
  // Pangkal lengan masuk ke dalam kubah
  p -= T * uR * 0.34 * pow(1.0 - s, 9.0);
  float k = s * uR;
  p += N * (sin(uTime * 0.55 + r.y * 6.3 - s * 3.8) * 0.2 + sin(uTime * 0.9 + r.z * 6.3 - s * 8.5) * 0.07) * k;
  p += B * (cos(uTime * 0.47 + r.z * 6.3 - s * 3.3) * 0.2 + sin(uTime * 0.8 + r.w * 6.3 - s * 7.5) * 0.06) * k;
  // Tiap lengan punya lengkungnya sendiri, jadi tidak jatuh lurus berjajar
  p += (N * (r.y - 0.5) + B * (r.w - 0.5)) * k * s * uShape.z * 0.42;
  // Pita melilit sumbunya sendiri; tepinya berkerut lebih panjang daripada tengahnya, seperti renda
  float psi = ang + r.y * 3.0 + cross_ * 1.57 + uTwist * s * TAU * (r.w > 0.5 ? 1.0 : -1.0);
  vec3 W = N * cos(psi) + B * sin(psi);
  vec3 M = cross(T, W);
  float taper = pow(1.0 - s, 0.6) * smoothstep(-0.04, 0.12, s);
  float e = w * w;
  float ph = s * uFrill.z * TAU + r.y * 20.0 + cross_ * 2.3 + w * 1.7 - uTime * 1.1;
  float A = uFrill.y * uR * taper * (0.75 + 0.25 * sin(s * 13.0 + r.w * 40.0));
  p += W * w * (uFrill.x * uR * taper * (0.8 + 0.2 * sin(s * 15.0 + r.z * 17.0)) + abs(w) * A * 0.3 * sin(ph * 2.0 + r.z * 6.3));
  p += M * e * A * (sin(ph) + 0.28 * sin(ph * 2.0 + r.w * 6.3));
  p += T * e * A * 0.38 * cos(ph);
  return p;
}

vec3 tentacle(float s, vec4 r) {
  vec3 P, T, N;
  spineAt(s * uShape.w * uR * (0.5 + 0.5 * r.y), P, T, N);
  vec3 B = cross(T, N);
  float ang = TAU * (r.x + 0.8 * (r.z - 0.5)) / uCount.y;
  // Berangkat dari bibir lonceng; denyutnya merambat turun sebagai gelombang
  vec3 lip = bell(ang / TAU, 0.985, 0.0, s * 0.6);
  vec3 p = P + (N * cos(ang) + B * sin(ang)) * length(lip.xz) * uR * mix(1.0, 0.5 + 0.35 * r.w, pow(s, 0.7)) - T * lip.y * uR;
  float k = s * uR;
  p += N * (sin(uTime * 0.6 + r.y * 6.3 - s * 5.0) * 0.26 + sin(uTime * 1.1 + r.z * 12.0 - s * 11.0) * 0.08) * k;
  p += B * (cos(uTime * 0.5 + r.w * 6.3 - s * 4.4) * 0.26 + sin(uTime * 1.0 + r.y * 15.0 - s * 10.0) * 0.07) * k;
  return p;
}

void main() {
  float u = position.x, v = position.y, part = position.z;
  vec3 p, n = vec3(0.0, 0.0, 1.0);
  vec4 mv;
  vFade = 1.0;
  if (part > 4.5 || abs(part - 3.0) < 0.5) {
    float inner = part < 4.0 ? 1.0 : 0.0;
    vec3 q = bell(u, v, inner, 0.0);
    // Normal dari beda hingga; di puncak kubah semua u bertemu, jadi v digeser sedikit
    float vv = max(v, 0.02);
    vec3 q0 = bell(u, vv, inner, 0.0);
    vec3 qu = bell(u + 0.004, vv, inner, 0.0) - q0, qv = bell(u, vv + 0.01, inner, 0.0) - q0;
    n = mat3(viewMatrix) * (uBasis * normalize(cross(qv, qu)));
    mv = viewMatrix * vec4(uCenter + uBasis * (q * uR), 1.0);
  } else if (abs(part - 2.0) < 0.5) {
    if (aRand.x > uCount.x - 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    p = arm(u, v, aRand);
    n = mat3(viewMatrix) * normalize(cross(arm(u + 0.07, v, aRand) - p, arm(u, v + 0.003, aRand) - p));
    mv = viewMatrix * vec4(uCenter + p, 1.0);
  } else if (abs(part - 1.0) < 0.5) {
    if (aRand.x > uCount.y - 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec4 a = viewMatrix * vec4(uCenter + tentacle(v, aRand), 1.0);
    vec4 b = viewMatrix * vec4(uCenter + tentacle(v + 0.02, aRand), 1.0);
    // Pita tipis menghadap kamera; tidak pernah lebih tipis dari ±1 piksel, selisihnya jadi transparansi
    float want = uR * 0.017 * mix(1.0, 0.35, v) * (0.7 + 0.6 * aRand.w);
    float px = 0.6 * uPx * -a.z;
    float half_ = max(want, px);
    vFade = want / half_;
    mv = a;
    mv.xyz += normalize(cross(b.xyz - a.xyz, a.xyz)) * half_ * u;
  } else {
    // Inti & halo: bidang yang selalu menghadap kamera
    float core = part > 3.5 ? 1.0 : 0.0;
    mv = viewMatrix * vec4(uCenter + uBasis[1] * uR * mix(0.0, uShape.x * 0.02, core), 1.0);
    mv.xy += vec2(u, v) * uR * mix(3.0, 1.05, core);
  }
  vUvP = position;
  vN = n;
  vView = -mv.xyz;
  vRand = aRand;
  vFade *= exp(-length(mv.xyz) * uFog);
  gl_Position = projectionMatrix * mv;
}
`;

const FRAG = /* glsl */ `
#define TAU 6.28318530718
uniform float uTime, uPhase, uSeed, uLobes, uGlow, uFade, uSpark, uExcite;
uniform vec4 uFrill;
uniform vec3 uCount;
uniform vec3 uBell, uRim, uCore, uArmTop, uArmTip, uTent;
varying vec3 vUvP;
varying vec3 vN;
varying vec3 vView;
varying vec4 vRand;
varying float vFade;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// Butir cahaya bulat yang tersebar acak
float dots(vec2 p) {
  vec2 i = floor(p);
  float k = hash(i + 3.7);
  vec2 c = 0.3 + 0.4 * vec2(hash(i), hash(i + 9.1));
  return smoothstep(0.16 * k + 0.03, 0.0, length(fract(p) - c)) * step(0.45, k);
}
// Gelombang cahaya yang merambat dari kubah ke ujung tentakel tiap denyut
float wave(float s) {
  float d = s - fract(uPhase) * 1.5 + 0.15;
  return exp(-d * d * 40.0);
}

void main() {
  float u = vUvP.x, v = vUvP.y, part = vUvP.z;
  vec3 V = normalize(vView);
  vec3 col = vec3(0.0);
  float a = 0.0;
  if (part > 4.5) {
    // Kubah luar: tengah bening, tepi menyala
    vec3 n = normalize(vN);
    float facing = gl_FrontFacing ? 1.0 : 0.0;
    float ndv = abs(dot(n, V));
    float f = 1.0 - ndv;
    float rim = pow(f, 2.4);
    float ang = u * TAU;
    float rib = pow(abs(cos(ang * uLobes * 0.5)), 26.0) * smoothstep(0.1, 0.45, v);
    float vein = pow(abs(cos(ang * uLobes * 1.5 + sin(v * 9.0 + uSeed) * 0.5)), 14.0) * smoothstep(0.45, 0.95, v) * 0.45;
    float lip = smoothstep(0.9, 0.985, v);
    float fleck = dots(vec2(cos(ang), sin(ang)) * v * 9.0 + uSeed * 7.0) * smoothstep(0.95, 0.4, v);
    // Kilap basah di kiri atas kubah
    vec3 h = normalize(normalize(vec3(-0.45, 0.85, 0.5)) + V);
    float spec = pow(max(dot(n, h), 0.0), 70.0) * facing;
    float sheen = pow(max(dot(n, h), 0.0), 9.0) * 0.22 * facing;
    col = uBell * (0.16 + 0.5 * f + 0.22 * v) + uRim * (rim * 0.95 + sheen + (rib * 0.34 + vein * 0.2) * (0.5 + f) + lip * 0.42 + fleck * 0.6);
    col += vec3(1.0) * spec * 0.85 + mix(uRim, vec3(1.0), 0.5) * lip * rib * 0.4;
    col *= mix(0.5, 1.0, facing);
    a = (0.12 + 0.42 * rim + 0.14 * v + 0.12 * rib + 0.2 * lip) * mix(0.5, 1.0, facing);
  } else if (part > 3.5) {
    // Inti: pendar lembut di tengah kubah
    float r = length(vec2(u, v));
    float g = pow(max(1.0 - r, 0.0), 2.2);
    col = uCore * g * (0.5 + 0.1 * sin(uTime * 0.9 + uSeed));
    a = g * 0.08;
  } else if (part > 2.5) {
    // Kubah dalam: lapisan otot di balik kubah luar
    vec3 n = normalize(vN);
    float f = 1.0 - abs(dot(n, V));
    float fib = 0.7 + 0.3 * cos(u * TAU * uLobes * 2.0);
    col = mix(uCore, uBell, smoothstep(0.35, 1.0, v) * 0.75) * (0.15 + 0.42 * pow(f, 1.6)) * fib + uRim * smoothstep(0.92, 1.0, v) * 0.3;
    a = 0.05 + 0.2 * f;
  } else if (part > 1.5) {
    // Lengan berumbai: tepi terang seperti renda, tengahnya tembus
    vec3 n = normalize(vN);
    float f = 1.0 - abs(dot(n, V));
    // Tepi terpotong tak beraturan supaya terbaca sebagai renda, bukan pita polos
    float e = abs(u);
    float lace = 0.62 * noise(vec2(v * uFrill.z * 8.0 + vRand.y * 50.0, u * 3.0 + 7.0)) + 0.38 * noise(vec2(v * uFrill.z * 21.0 + vRand.w * 50.0, u * 7.0 + 3.0));
    float cut = 0.74 + 0.26 * noise(vec2(v * uFrill.z * 5.0 + vRand.z * 80.0, u > 0.0 ? 3.0 : 9.0));
    float inside = smoothstep(cut, cut - 0.1, e);
    float hem = smoothstep(cut - 0.42, cut - 0.08, e);
    float fold = 0.5 + 0.5 * dot(n, normalize(vec3(-0.3, 0.8, 0.5)));
    vec3 base = mix(uArmTop, uArmTip, smoothstep(0.05, 0.85, v + (vRand.z - 0.5) * 0.25));
    col = base * (0.14 + 0.5 * fold * fold + 0.45 * pow(f, 1.6)) * (0.35 + 1.0 * lace);
    col += mix(base, vec3(1.0), 0.4) * hem * lace * lace * 1.15;
    a = (0.3 + 0.22 * hem) * (0.6 + 0.4 * lace);
    // Banyak lengan bertumpuk di pangkal: cahayanya dibagi supaya tidak jadi putih rata
    col *= mix(1.0, 0.62, smoothstep(0.25, 0.0, v)) * sqrt(6.5 / (uCount.x + 1.0));
    col += uCore * exp(-v * 9.0) * 0.16;
    float tip = smoothstep(1.0, 0.7, v) * smoothstep(0.0, 0.06, v) * inside;
    col *= tip * (1.0 + (0.5 + uExcite) * wave(v));
    a *= tip;
  } else if (part > 0.5) {
    // Tentakel: benang bercahaya, memudar ke ujung; sebagian jenis berbutir kilau
    float bead = pow(max(sin(v * (70.0 + vRand.z * 50.0) + vRand.y * 40.0), 0.0), 30.0);
    float tip = pow(1.0 - v, 0.8);
    float soft = 1.0 - pow(abs(u), 3.0);
    col = mix(uTent, uArmTip, v * 0.6) * (0.55 + 0.35 * vRand.w) * tip * soft;
    col += mix(uRim, vec3(1.0), 0.6) * bead * uSpark * (0.4 + 0.6 * sin(uTime * 2.0 + vRand.y * 40.0 + v * 20.0)) * tip;
    col *= 1.0 + (0.7 + uExcite * 1.6) * wave(v);
    a = 0.3 * tip * soft;
  } else {
    float r = length(vec2(u, v));
    float g = pow(max(1.0 - r, 0.0), 3.0);
    col = mix(uBell, uRim, 0.45) * g * (0.3 + uExcite * 0.22);
  }
  // Warna sudah dikalikan alpha (premultiplied): cahaya menambah, badan sedikit menutupi yang di belakangnya
  gl_FragColor = vec4(col * uGlow * (1.0 + 0.3 * uExcite), a) * uFade * vFade;
}
`;

export type JellyLook = {
  /** Tinggi kubah, kelengkungan, panjang lengan, panjang tentakel (satuan: jari-jari lonceng) */
  shape: [number, number, number, number];
  /** Lebar lengan, tinggi rumbai, jumlah rumbai, sebaran lengan */
  frill: [number, number, number, number];
  /** Jumlah pita lengan (maks. 8). `paired`: dua pita menyilang jadi satu lengan tebal */
  arms: number;
  paired?: boolean;
  tentacles: number;
  /** Jumlah rusuk kubah */
  lobes: number;
  /** Lilitan lengan (putaran) */
  twist: number;
  /** Butir kilau di tentakel, 0..1 */
  spark: number;
  bell: number;
  rim: number;
  core: number;
  armTop: number;
  armTip: number;
  tentacle: number;
};

/** Jenis ubur-ubur liar */
export const JELLY_LOOKS: JellyLook[] = [
  // Kubah ungu dengan inti merah muda-jingga, lengan panjang yang memudar jadi biru
  { shape: [0.88, 1.0, 5.0, 5.6], frill: [0.2, 0.2, 13, 0.3], arms: 8, paired: true, tentacles: 26, lobes: 16, twist: 0.9, spark: 0.12,
    bell: 0x6a3df0, rim: 0xb9b2ff, core: 0xff7a6a, armTop: 0xff6f8a, armTip: 0x4a36e8, tentacle: 0xb07bff },
  // Biru menyala, kubah lebar, lengan tebal berumbai
  { shape: [0.68, 0.94, 4.6, 3.4], frill: [0.27, 0.26, 12, 0.34], arms: 8, paired: true, tentacles: 34, lobes: 20, twist: 0.7, spark: 0,
    bell: 0x0d4fd8, rim: 0x7fd8ff, core: 0x8df0ff, armTop: 0x4fb4ff, armTip: 0x163fe0, tentacle: 0x3f86ff },
  // Toska tembus pandang, lengan pendek mengembang, inti putih kehijauan
  { shape: [0.94, 1.02, 2.6, 2.9], frill: [0.17, 0.12, 9, 0.66], arms: 8, tentacles: 18, lobes: 18, twist: 0.5, spark: 0,
    bell: 0x1b5f92, rim: 0x64bde4, core: 0xc9ffe6, armTop: 0xaeeed8, armTip: 0x2f86a0, tentacle: 0x4a9fbc },
  // Kristal: hampir putih, rusuk jelas, lengan panjang meliuk
  { shape: [0.96, 1.02, 3.8, 3.0], frill: [0.13, 0.12, 12, 0.5], arms: 8, tentacles: 12, lobes: 14, twist: 0.4, spark: 0,
    bell: 0x6f9aa8, rim: 0xeafcff, core: 0xf2ffff, armTop: 0xdcefee, armTip: 0x7fa9b0, tentacle: 0xbcd8dc },
  // Biru langit, kubah tinggi, tentakel tipis panjang
  { shape: [0.96, 1.0, 3.4, 4.6], frill: [0.13, 0.14, 11, 0.16], arms: 6, paired: true, tentacles: 38, lobes: 16, twist: 1.1, spark: 0,
    bell: 0x2f86dc, rim: 0xbfe8ff, core: 0xdff6ff, armTop: 0x92d2ff, armTip: 0x2f80d6, tentacle: 0x63b6f4 },
  // Putih keunguan dengan butir kilau di sepanjang tentakel
  { shape: [0.82, 1.0, 4.8, 4.4], frill: [0.2, 0.21, 13, 0.28], arms: 8, paired: true, tentacles: 32, lobes: 18, twist: 1.0, spark: 1,
    bell: 0x6f74f0, rim: 0xe8ecff, core: 0xffffff, armTop: 0xcdd6ff, armTip: 0x6a72f2, tentacle: 0xa9b6ff },
];

/** SEA AI: biru laut dengan inti merah muda lembut, supaya tetap dikenali di antara ubur-ubur liar */
export const SEA_AI_LOOK: JellyLook = {
  shape: [0.9, 1.0, 3.2, 3.9], frill: [0.19, 0.18, 9, 0.26], arms: 8, paired: true, tentacles: 28, lobes: 16, twist: 0.9, spark: 0,
  bell: 0x2b7fe6, rim: 0xc4ecff, core: 0xffa9d8, armTop: 0xb9c8ff, armTip: 0x3f8df0, tentacle: 0x74c4ff,
};

/** Geometri bersama; `low` untuk HP */
export function jellyGeometry(detail: "high" | "low") {
  const q =
    detail === "high"
      ? { bu: 80, bv: 26, arms: 8, armS: 150, armW: 6, tent: 38, tentS: 40 }
      : { bu: 44, bv: 14, arms: 8, armS: 72, armW: 4, tent: 24, tentS: 22 };
  const pos: number[] = [];
  const rnd: number[] = [];
  const idx: number[] = [];
  const grid = (part: number, nu: number, nv: number, u0: number, v0: number, r: number[]) => {
    const base = pos.length / 3;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        pos.push(u0 + (1 - u0) * (i / nu), v0 + (1 - v0) * (j / nv), part);
        rnd.push(...r);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i;
        const c = a + nu + 1;
        idx.push(a, c, a + 1, a + 1, c, c + 1);
      }
  };
  const some = (i: number) => [i, Math.random(), Math.random(), Math.random()];
  // Urutan gambar dari belakang ke depan (tanpa depth write)
  grid(PART.halo, 1, 1, -1, -1, [0, 0, 0, 0]);
  for (let i = 0; i < q.tent; i++) grid(PART.tentacle, 1, q.tentS, -1, 0, some(i));
  for (let i = 0; i < q.arms; i += 2) {
    const [, a, b, c] = some(i);
    grid(PART.arm, q.armW, q.armS, -1, 0, [i, a, b, c]);
    grid(PART.arm, q.armW, q.armS, -1, 0, [i + 1, a, b, c]);
  }
  grid(PART.inner, q.bu, Math.round(q.bv * 0.7), 0, 0, [0, 0, 0, 0]);
  grid(PART.core, 1, 1, -1, -1, [0, 0, 0, 0]);
  grid(PART.bell, q.bu, q.bv, 0, 0, [0, 0, 0, 0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aRand", new THREE.Float32BufferAttribute(rnd, 4));
  g.setIndex(idx);
  return g;
}

/** Warna apa adanya di layar (shader ini tidak lewat tone mapping), jadi tanpa konversi ke linear */
const rgb = (hex: number) => new THREE.Vector3((hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);

const UP = new THREE.Vector3(0, 1, 0);
/** Tekukan terbesar antar ruas ekor (kosinus ±20°) */
const MAX_BEND = 0.94;

/** Seekor ubur-ubur. Pemanggil mengatur `pos`, `axis`, dan `phase`; update() menyeret ekornya dan mengisi uniform. */
export class Jelly {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  readonly pos = new THREE.Vector3();
  /** Arah puncak kubah (arah renang) */
  readonly axis = new THREE.Vector3(0, 1, 0);
  /** Denyut: bagian bulat = jumlah denyut, pecahan = posisi dalam satu denyut */
  phase = Math.random();
  spin = Math.random() * 6;
  private nodes = Array.from({ length: NODES }, () => new THREE.Vector3());
  private seg: number;
  private quat = new THREE.Quaternion();
  private turn = new THREE.Quaternion();
  private mat = new THREE.Matrix4();
  private tmp = new THREE.Vector3();
  private dir = new THREE.Vector3();
  private prev = new THREE.Vector3();
  readonly u;

  constructor(
    geometry: THREE.BufferGeometry,
    look: JellyLook,
    readonly radius: number,
  ) {
    const span = Math.max(look.shape[2], look.shape[3]) * radius;
    this.seg = span / (NODES - 1);
    this.u = {
      uTime: { value: 0 },
      uPhase: { value: 0 },
      uSeed: { value: Math.random() * 6.28 },
      uR: { value: radius },
      uPx: { value: 0.001 },
      uSpan: { value: span },
      uFog: { value: 0 },
      uLobes: { value: look.lobes },
      uTwist: { value: look.twist },
      uShape: { value: new THREE.Vector4(...look.shape) },
      uFrill: { value: new THREE.Vector4(...look.frill) },
      uCount: { value: new THREE.Vector3(look.arms, look.tentacles, look.paired ? 1 : 0) },
      uBasis: { value: new THREE.Matrix3() },
      uCenter: { value: this.pos },
      uSpine: { value: Array.from({ length: NODES }, () => new THREE.Vector3()) },
      uSide: { value: Array.from({ length: NODES }, () => new THREE.Vector3(1, 0, 0)) },
      uGlow: { value: 1 },
      uFade: { value: 1 },
      uSpark: { value: look.spark },
      uExcite: { value: 0 },
      uBell: { value: rgb(look.bell) },
      uRim: { value: rgb(look.rim) },
      uCore: { value: rgb(look.core) },
      uArmTop: { value: rgb(look.armTop) },
      uArmTip: { value: rgb(look.armTip) },
      uTent: { value: rgb(look.tentacle) },
    };
    this.mesh = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.OneFactor,
        blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      }),
    );
    this.mesh.frustumCulled = false;
  }

  /** Ekor lurus di belakang badan (saat pertama muncul atau pindah jauh) */
  straighten() {
    this.nodes.forEach((n, i) => n.copy(this.pos).addScaledVector(this.axis, -i * this.seg));
  }

  /** Pindahkan seluruh badan & ekornya sekaligus, tanpa menyeret ekor di air */
  shift(dx: number, dy: number, dz: number) {
    this.pos.set(this.pos.x + dx, this.pos.y + dy, this.pos.z + dz);
    this.nodes.forEach((n) => n.set(n.x + dx, n.y + dy, n.z + dz));
  }

  /** Tekanan otot pada saat ini, 0..1 (dipakai pemanggil untuk dorongan renang) */
  get thrust() {
    const p = this.phase - Math.floor(this.phase);
    return p < 0.22 ? Math.sin((p / 0.22) * Math.PI) : 0;
  }

  update(dt: number, t: number) {
    // Kerangka lonceng: sumbu + putaran pelan di sumbunya sendiri
    this.quat.setFromUnitVectors(UP, this.axis).multiply(this.turn.setFromAxisAngle(UP, this.spin));
    this.mat.makeRotationFromQuaternion(this.quat);
    this.u.uBasis.value.setFromMatrix4(this.mat);

    // Rantai ekor: tiap titik diam di air, turun pelan, dan baru ikut kalau tertarik titik di depannya
    const { nodes, seg, dir, prev, tmp } = this;
    nodes[0].copy(this.pos);
    prev.copy(this.axis).negate();
    const side = this.u.uSide.value;
    side[0].setFromMatrix3Column(this.u.uBasis.value, 0);
    for (let i = 1; i < NODES; i++) {
      const k = i / (NODES - 1);
      const n = nodes[i];
      n.y -= this.radius * 0.3 * k * dt;
      n.x += Math.sin(t * 0.4 + i * 0.6) * this.radius * 0.05 * k * dt;
      dir.subVectors(n, nodes[i - 1]);
      if (dir.lengthSq() < 1e-8) dir.copy(prev);
      dir.normalize();
      // Pangkal ekor kaku mengikuti badan, ujungnya lemas
      dir.lerp(prev, 1 - Math.exp(-dt * (14 * (1 - k) ** 2 + 0.7))).normalize();
      // Tekukan antar ruas dibatasi, jadi belokan tajam tersebar jadi lengkungan
      const bend = dir.dot(prev);
      if (bend < MAX_BEND) {
        dir.addScaledVector(prev, -bend);
        if (dir.lengthSq() < 1e-6) dir.copy(side[i - 1]);
        dir.normalize().multiplyScalar(Math.sqrt(1 - MAX_BEND ** 2)).addScaledVector(prev, MAX_BEND);
      }
      n.copy(nodes[i - 1]).addScaledVector(dir, seg);
      prev.copy(dir);
      side[i].copy(side[i - 1]).addScaledVector(dir, -tmp.copy(side[i - 1]).dot(dir)).normalize();
    }
    this.u.uSpine.value.forEach((s, i) => s.subVectors(nodes[i], this.pos));
    this.u.uPhase.value = this.phase;
    this.u.uTime.value = t;
  }

  dispose() {
    this.mesh.material.dispose();
  }
}
