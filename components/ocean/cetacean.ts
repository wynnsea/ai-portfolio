/*
 * Lumba-lumba & paus prosedural (tanpa file model): badan dibangun dari profil spline per irisan, sirip dari
 * kontur 2D yang diekstrusi tipis lalu ditirus ke ujung. Semua digabung jadi satu geometri dengan atribut:
 *   aSpine  posisi sepanjang tulang punggung (0 = ujung moncong, 1 = pangkal ekor, >1 = sirip ekor)
 *   color   pola warna countershading (punggung gelap, sisi abu, perut pucat), mata, garis mulut
 *
 * Gerak renang di vertex shader: gelombang naik-turun (dorso-ventral, khas mamalia laut, bukan kiri-kanan seperti
 * ikan) yang membesar ke arah ekor. Tiap irisan diputar mengikuti kemiringan gelombang sehingga sirip ekor ikut
 * mengangguk. uBend membengkokkan badan ke samping saat berbelok.
 *
 * Satuan: 1 = 1 meter. Badan sepanjang 2,2 di sumbu z, kepala menghadap +z (cocok dengan Object3D.lookAt).
 */

import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const BODY_LEN = 2.2;
const zOf = (s: number) => BODY_LEN / 2 - s * BODY_LEN;

/** [s, jari-jari atas, jari-jari bawah, setengah lebar, pergeseran pusat vertikal] */
type Key = [number, number, number, number, number];

type Palette = { top: number[]; flank: number[]; belly: number[]; eye: number[] };

export type BodyPlan = {
  keys: Key[];
  palette: Palette;
  dorsal: { outline: [number, number][]; at: number; thickness: number };
  pectoral: { outline: [number, number][]; at: number; offset: [number, number]; droop: number; sweep: number };
  fluke: { half: [number, number][]; scale: number };
  eyeAt: number;
};

// Lumba-lumba hidung botol: moncong pendek, dahi (melon) membulat dengan lipatan jelas, batang ekor pipih tinggi
export const DOLPHIN: BodyPlan = {
  keys: [
    [0.0, 0.012, 0.012, 0.014, -0.05],
    [0.04, 0.033, 0.04, 0.038, -0.055],
    [0.08, 0.05, 0.062, 0.056, -0.05],
    [0.1, 0.092, 0.075, 0.076, -0.03],
    [0.15, 0.152, 0.112, 0.116, -0.006],
    [0.22, 0.19, 0.152, 0.15, 0.0],
    [0.32, 0.224, 0.19, 0.178, 0.0],
    [0.42, 0.234, 0.198, 0.184, 0.0],
    [0.55, 0.21, 0.178, 0.158, 0.005],
    [0.68, 0.16, 0.13, 0.108, 0.01],
    [0.8, 0.106, 0.08, 0.058, 0.012],
    [0.9, 0.07, 0.05, 0.03, 0.01],
    [0.97, 0.04, 0.03, 0.02, 0.005],
    [1.0, 0.016, 0.012, 0.012, 0.0],
  ],
  palette: {
    top: [0.026, 0.036, 0.048],
    flank: [0.11, 0.13, 0.15],
    belly: [0.52, 0.5, 0.49],
    eye: [0.004, 0.004, 0.005],
  },
  dorsal: {
    outline: [
      [0.0, -0.07], [0.02, 0.05], [0.07, 0.15], [0.14, 0.235], [0.205, 0.29], [0.215, 0.282],
      [0.195, 0.21], [0.2, 0.12], [0.23, 0.04], [0.28, -0.07],
    ],
    at: 0.42,
    thickness: 0.034,
  },
  pectoral: {
    outline: [
      [0.0, 0.06], [0.1, 0.07], [0.2, 0.046], [0.29, 0.004], [0.34, -0.04], [0.32, -0.062],
      [0.22, -0.046], [0.1, -0.032], [0.0, -0.046],
    ],
    at: 0.27,
    offset: [0.1, -0.1],
    droop: 0.55,
    sweep: 0.6,
  },
  fluke: {
    half: [
      [0.0, -0.15], [0.08, -0.172], [0.18, -0.19], [0.28, -0.2], [0.34, -0.207], [0.3, -0.16],
      [0.2, -0.08], [0.1, -0.025], [0.0, 0.02],
    ],
    scale: 1,
  },
  eyeAt: 0.135,
};

// Paus (siluet di zona senja): kepala lebar & datar, sirip dada sangat panjang, sirip punggung kecil jauh di belakang
export const WHALE: BodyPlan = {
  keys: [
    [0.0, 0.03, 0.05, 0.07, -0.02],
    [0.06, 0.09, 0.12, 0.12, -0.01],
    [0.15, 0.14, 0.17, 0.17, 0.0],
    [0.3, 0.17, 0.2, 0.19, 0.0],
    [0.45, 0.17, 0.19, 0.18, 0.0],
    [0.6, 0.14, 0.15, 0.14, 0.005],
    [0.75, 0.09, 0.09, 0.08, 0.01],
    [0.88, 0.05, 0.045, 0.03, 0.01],
    [1.0, 0.02, 0.015, 0.012, 0.0],
  ],
  palette: {
    top: [0.012, 0.016, 0.022],
    flank: [0.02, 0.026, 0.034],
    belly: [0.09, 0.1, 0.11],
    eye: [0.003, 0.003, 0.004],
  },
  dorsal: {
    outline: [[0.0, -0.05], [0.05, 0.03], [0.09, 0.06], [0.11, 0.055], [0.12, 0.0], [0.16, -0.05]],
    at: 0.64,
    thickness: 0.03,
  },
  pectoral: {
    outline: [
      [0.0, 0.07], [0.2, 0.06], [0.45, 0.03], [0.65, -0.01], [0.72, -0.04], [0.68, -0.06],
      [0.45, -0.04], [0.2, -0.04], [0.0, -0.05],
    ],
    at: 0.24,
    offset: [0.13, -0.12],
    droop: 0.45,
    sweep: 0.75,
  },
  fluke: {
    half: [
      [0.0, -0.14], [0.1, -0.17], [0.25, -0.2], [0.42, -0.22], [0.46, -0.2], [0.38, -0.13],
      [0.22, -0.06], [0.1, -0.02], [0.0, 0.02],
    ],
    scale: 1,
  },
  eyeAt: 0.2,
};

function catmull(p0: number, p1: number, p2: number, p3: number, t: number) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

function profile(keys: Key[], s: number) {
  let i = 0;
  while (i < keys.length - 2 && s > keys[i + 1][0]) i++;
  const k0 = keys[Math.max(0, i - 1)];
  const k1 = keys[i];
  const k2 = keys[i + 1];
  const k3 = keys[Math.min(keys.length - 1, i + 2)];
  const t = Math.min(1, Math.max(0, (s - k1[0]) / (k2[0] - k1[0])));
  const out = [1, 2, 3, 4].map((c) => catmull(k0[c], k1[c], k2[c], k3[c], t));
  return { ru: Math.max(0.004, out[0]), rl: Math.max(0.004, out[1]), w: Math.max(0.004, out[2]), cy: out[3] };
}

const sstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix3 = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);

function bodyColor(plan: BodyPlan, x: number, y: number, s: number) {
  const { ru, rl, w, cy } = profile(plan.keys, s);
  const p = plan.palette;
  const v = y >= cy ? (y - cy) / ru : (y - cy) / rl;
  // "Jubah" gelap di punggung turun lebih rendah di tengah badan (khas lumba-lumba hidung botol)
  const cape = 0.42 - 0.32 * sstep(0.2, 0.42, s) * (1 - sstep(0.62, 0.85, s));
  let c = mix3(p.flank, p.top, sstep(cape - 0.22, cape + 0.14, v));
  const belly = sstep(-0.2, -0.62, v) * (1 - sstep(0.74, 0.96, s)) * sstep(0.02, 0.07, s);
  c = mix3(c, p.belly, belly);
  // Garis mulut tipis di moncong
  if (s < 0.1 && Math.abs(v + 0.1) < 0.09) c = mix3(c, p.top, 0.55);
  // Mata + bercak gelap di sekitarnya
  const ez = zOf(plan.eyeAt);
  const e = profile(plan.keys, plan.eyeAt);
  const dEye = Math.hypot(Math.abs(x) - e.w * 0.93, y - (e.cy + 0.01), zOf(s) - ez);
  if (dEye < 0.055) c = mix3(c, p.top, sstep(0.055, 0.03, dEye) * 0.6);
  if (dEye < 0.02) c = mix3(c, p.eye, sstep(0.02, 0.012, dEye));
  void w;
  return c;
}

function buildBody(plan: BodyPlan, rings: number, seg: number) {
  const pos: number[] = [];
  const spine: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const e = 2 / 2.25; // eksponen superelips: irisan sedikit "kotak", lebih alami dari elips murni

  for (let j = 0; j <= rings; j++) {
    const s = Math.pow(j / rings, 1.18); // irisan lebih rapat di kepala
    const { ru, rl, w, cy } = profile(plan.keys, s);
    const z = zOf(s);
    for (let k = 0; k < seg; k++) {
      const th = (k / seg) * Math.PI * 2;
      const c = Math.cos(th);
      const sn = Math.sin(th);
      const y = cy + (c >= 0 ? ru : rl) * Math.sign(c) * Math.pow(Math.abs(c), e);
      const x = w * Math.sign(sn) * Math.pow(Math.abs(sn), e);
      pos.push(x, y, z);
      spine.push(s);
      col.push(...bodyColor(plan, x, y, s));
    }
  }
  for (let j = 0; j < rings; j++) {
    for (let k = 0; k < seg; k++) {
      const a = j * seg + k;
      const b = j * seg + ((k + 1) % seg);
      const c = (j + 1) * seg + k;
      const d = (j + 1) * seg + ((k + 1) % seg);
      idx.push(a, c, b, b, c, d);
    }
  }
  // Tutup ujung moncong & ujung ekor
  const head = profile(plan.keys, 0);
  const tip = pos.length / 3;
  pos.push(0, head.cy, zOf(0) + 0.012);
  spine.push(0);
  col.push(...plan.palette.top);
  const end = pos.length / 3;
  pos.push(0, 0, zOf(1) - 0.01);
  spine.push(1);
  col.push(...plan.palette.top);
  const last = rings * seg;
  for (let k = 0; k < seg; k++) {
    idx.push(tip, k, (k + 1) % seg);
    idx.push(last + k, end, last + ((k + 1) % seg));
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aSpine", new THREE.Float32BufferAttribute(spine, 1));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Pastikan normal menghadap keluar (urutan segitiga bergantung arah sudut irisan)
  const n = g.getAttribute("normal");
  const probe = Math.round(rings * 0.4) * seg; // titik paling atas di tengah badan
  if (n.getY(probe) < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  return g;
}

/** Sirip: kontur 2D diekstrusi tipis, tepinya dibulatkan (bevel), lalu ditirus ke ujung. */
function fin(outline: [number, number][], thickness: number, taper: (x: number, y: number) => number) {
  const shape = new THREE.Shape();
  shape.moveTo(outline[0][0], outline[0][1]);
  shape.splineThru(outline.slice(1).map(([x, y]) => new THREE.Vector2(x, y)));
  shape.closePath();
  const ex = new THREE.ExtrudeGeometry(shape, {
    depth: thickness * 0.4,
    bevelEnabled: true,
    bevelThickness: thickness * 0.3,
    bevelSize: thickness * 0.25,
    bevelSegments: 2,
    curveSegments: 40,
    steps: 1,
  });
  ex.deleteAttribute("uv");
  ex.deleteAttribute("normal");
  ex.translate(0, 0, -thickness * 0.2);
  const g = mergeVertices(ex, 1e-5);
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * taper(p.getX(i), p.getY(i)));
  return g;
}

function finish(g: THREE.BufferGeometry, color: (x: number, y: number, z: number) => number[], spineMax = 1.14) {
  g.computeVertexNormals();
  const p = g.getAttribute("position");
  const spine = new Float32Array(p.count);
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    spine[i] = Math.min(spineMax, Math.max(0, (BODY_LEN / 2 - p.getZ(i)) / BODY_LEN));
    col.set(color(p.getX(i), p.getY(i), p.getZ(i)), i * 3);
  }
  g.setAttribute("aSpine", new THREE.BufferAttribute(spine, 1));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}

export function buildCetacean(plan: BodyPlan, detail: "high" | "low" = "high") {
  const body = buildBody(plan, detail === "high" ? 110 : 56, detail === "high" ? 36 : 20);
  const pal = plan.palette;

  // Sirip punggung: kontur (x = ke belakang, y = ke atas) → diputar supaya x menjadi −z, ketebalan ke samping
  const d = plan.dorsal;
  const dHeight = Math.max(...d.outline.map((p) => p[1]));
  const dorsal = fin(d.outline, d.thickness, (_x, y) => 1 - 0.78 * Math.min(1, Math.max(0, y / dHeight)));
  dorsal.rotateY(Math.PI / 2);
  const top = profile(plan.keys, d.at + 0.05);
  dorsal.translate(0, top.cy + top.ru - 0.02, zOf(d.at));
  finish(dorsal, () => pal.top);

  // Sirip dada kanan & kiri
  const pc = plan.pectoral;
  const span = Math.max(...pc.outline.map((p) => p[0]));
  const pTaper = (x: number) => 1 - 0.72 * Math.min(1, Math.abs(x) / span);
  const pColor = (_x: number, y: number) => mix3(pal.top, pal.flank, y < pc.offset[1] - 0.02 ? 0.6 : 0.15);
  const right = fin(pc.outline, 0.03, pTaper);
  right.rotateX(Math.PI / 2);
  right.rotateZ(-pc.droop);
  right.rotateY(pc.sweep);
  right.translate(pc.offset[0], pc.offset[1], zOf(pc.at));
  finish(right, pColor);
  const left = fin(
    pc.outline.map(([x, y]) => [-x, y] as [number, number]),
    0.03,
    pTaper,
  );
  left.rotateX(Math.PI / 2);
  left.rotateZ(pc.droop);
  left.rotateY(-pc.sweep);
  left.translate(-pc.offset[0], pc.offset[1], zOf(pc.at));
  finish(left, pColor);

  // Sirip ekor (fluke) horizontal dengan lekuk di tengah
  const half = plan.fluke.half;
  const full: [number, number][] = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y] as [number, number])];
  const fSpan = Math.max(...half.map((p) => p[0]));
  const fluke = fin(full, 0.03, (x) => 1 - 0.7 * Math.min(1, Math.abs(x) / fSpan));
  fluke.rotateX(Math.PI / 2);
  fluke.translate(0, 0, zOf(1) + 0.02);
  finish(fluke, (_x, y) => (y >= 0 ? pal.top : mix3(pal.top, pal.flank, 0.25)));

  const merged = mergeGeometries([body, dorsal, right, left, fluke]);
  merged.computeBoundingSphere();
  return merged;
}

export type SwimUniforms = {
  uPhase: { value: number };
  uAmp: { value: number };
  uBend: { value: number };
  uTime: { value: number };
  uCaustic: { value: number };
  uRim: { value: number };
};

/** Material kulit basah: clearcoat untuk kilap air, belang halus, dan kaustik (pola cahaya) saat dekat permukaan. */
export function cetaceanMaterial(opts: { roughness?: number; clearcoat?: number } = {}) {
  const uniforms: SwimUniforms = {
    uPhase: { value: 0 },
    uAmp: { value: 1 },
    uBend: { value: 0 },
    uTime: { value: 0 },
    uCaustic: { value: 0 },
    uRim: { value: 0 },
  };
  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: opts.roughness ?? 0.42,
    metalness: 0,
    clearcoat: opts.clearcoat ?? 0.7,
    clearcoatRoughness: 0.22,
    specularIntensity: 0.6,
  });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
attribute float aSpine;
uniform float uPhase;
uniform float uAmp;
uniform float uBend;
varying vec3 vSwimWorld;
varying vec3 vSwimLocal;
varying float vSwimUp;
float swimY(float s) {
  float a = uAmp * (0.01 + 0.15 * pow(clamp((s - 0.28) / 0.72, 0.0, 1.0), 1.7));
  return a * sin(uPhase - s * 3.2);
}
float swimX(float s) { return uBend * pow(max(s - 0.25, 0.0), 2.0); }
void swimTf(float sRaw, out vec3 off, out mat3 R) {
  float s = min(sRaw, 1.0);
  float e = 0.01;
  float pitch = atan((swimY(s + e) - swimY(s)) / (e * 2.2));
  float yaw = atan((swimX(s + e) - swimX(s)) / (e * 2.2));
  if (sRaw > 1.0) pitch += uAmp * 0.28 * sin(uPhase - 3.9) * clamp((sRaw - 1.0) * 12.0, 0.0, 1.0);
  float cp = cos(pitch), sp = sin(pitch);
  mat3 Rx = mat3(1.0, 0.0, 0.0, 0.0, cp, sp, 0.0, -sp, cp);
  float cb = cos(-yaw), sb = sin(-yaw);
  mat3 Ry = mat3(cb, 0.0, -sb, 0.0, 1.0, 0.0, sb, 0.0, cb);
  R = Ry * Rx;
  off = vec3(swimX(s), swimY(s), 0.0);
}`,
      )
      .replace(
        "#include <beginnormal_vertex>",
        /* glsl */ `#include <beginnormal_vertex>
vec3 swOff; mat3 swR;
swimTf(aSpine, swOff, swR);
objectNormal = swR * objectNormal;`,
      )
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `#include <begin_vertex>
{
  vec3 spineP = vec3(0.0, 0.0, 1.1 - 2.2 * min(aSpine, 1.0));
  transformed = spineP + swOff + swR * (transformed - spineP);
  vSwimLocal = position;
  vSwimWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vSwimUp = normalize(mat3(modelMatrix) * objectNormal).y;
}`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
uniform float uTime;
uniform float uCaustic;
uniform float uRim;
varying vec3 vSwimWorld;
varying vec3 vSwimLocal;
varying float vSwimUp;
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
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
// Belang halus kulit (goresan & bintik), di ruang lokal supaya ikut bergerak bersama badan
diffuseColor.rgb *= 0.9 + 0.16 * swNoise(vSwimLocal * vec3(9.0, 14.0, 5.0)) + 0.06 * swNoise(vSwimLocal * 40.0);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * swCaustic(vSwimWorld.xz, uTime) * uCaustic * clamp(vSwimUp * 0.8 + 0.4, 0.0, 1.0);
// Cahaya tepi (bulan dari belakang): siluet tetap terbaca di laut malam
totalEmissiveRadiance += vec3(0.1, 0.2, 0.34) * uRim * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.5);`,
      )
      .replace(
        "#include <lights_physical_fragment>",
        /* glsl */ `#include <lights_physical_fragment>
// Kilap basah hanya ada di atas air. Di dalam air indeks bias kulit & air hampir sama, jadi pantulan cerminnya hilang
// (tanpa ini sirip ekor yang datar memantulkan matahari jadi putih polos).
float swWet = smoothstep(-0.3, 0.1, vSwimWorld.y);
material.clearcoat *= mix(0.05, 1.0, swWet);
material.roughness = mix(max(material.roughness, 0.7), material.roughness, swWet);`,
      );
  };
  mat.customProgramCacheKey = () => "cetacean-v2";
  return { material: mat, uniforms };
}
