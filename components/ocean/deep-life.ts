/*
 * Penghuni laut dalam, masing-masing di zona tempat mereka memang hidup (letaknya diatur deep-sea.ts):
 * - Siphonophore: rantai hewan kecil bercahaya sepanjang belasan meter, zona batial
 * - Dumbo: gurita dumbo yang berenang dengan sirip telinganya, zona abisal
 * - Snailfish: ikan siput Mariana, ikan yang hidup paling dalam (6.200–8.200 m), zona hadal
 * - Amphipods: kerumunan udang kecil yang tertarik cahaya lentera di dasar palung
 * Semua geraknya dihitung di shader; yang dihitung tiap bingkai hanya letak badannya.
 */

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { spline } from "@/components/ocean/cetacean";
import { rand } from "@/components/ocean/life";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const sstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Kurva halus lewat titik-titik [posisi, nilai] */
const curve = (keys: [number, number][]) => spline(keys.map((k) => k[0]), keys.map((k) => k[1]));

/** Permukaan dari cincin-cincin titik; `at(j, k)` = titik ke-k di cincin ke-j, warnanya dari `tint` */
function skinOf(rings: number, n: number, at: (j: number, k: number) => number[], tint: (j: number, k: number) => number[], extra?: (j: number, k: number) => number) {
  const pos: number[] = [];
  const col: number[] = [];
  const more: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= rings; j++) {
    for (let k = 0; k < n; k++) {
      pos.push(...at(j, k));
      col.push(...tint(j, k));
      more.push(extra?.(j, k) ?? 0);
      if (j === rings) continue;
      const a = j * n + k;
      const b = j * n + ((k + 1) % n);
      idx.push(a, a + n, b, b, a + n, b + n);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("aPart", new THREE.Float32BufferAttribute(more, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Kulit lunak: sebagian cahaya lampu menembusnya, tepinya berpendar tipis seperti agar-agar. Merahnya diserap air */
const softSkin = (fragment: string) =>
  fragment
    .replace("#include <common>", "#include <common>\nuniform float uLamp;")
    .replace(
      "#include <emissivemap_fragment>",
      /* glsl */ `#include <emissivemap_fragment>
float softEdge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
totalEmissiveRadiance += diffuseColor.rgb * uLamp * (0.06 + 0.7 * softEdge * softEdge);`,
    )
    .replace("#include <opaque_fragment>", "#include <opaque_fragment>\ngl_FragColor.rgb *= exp(-vFogDepth * vec3(0.062, 0.014, 0.006));");

// ------------------------------------------------------------------ gurita dumbo

export function dumboGeometry() {
  const arms = 8;
  const n = arms * 10;
  const rings = 44;
  // Kubah kepala, pinggang di setinggi mata, lalu selaput lengan yang mengembang seperti payung: [v, jari-jari], [v, tinggi]
  const wide = curve([[0, 0.0], [0.05, 0.07], [0.12, 0.128], [0.22, 0.177], [0.33, 0.197], [0.43, 0.194], [0.52, 0.196], [0.62, 0.236], [0.74, 0.318], [0.87, 0.412], [1, 0.49]]);
  const high = curve([[0, 0.33], [0.05, 0.322], [0.12, 0.296], [0.22, 0.232], [0.33, 0.142], [0.43, 0.062], [0.52, -0.005], [0.62, -0.07], [0.74, -0.143], [0.87, -0.232], [1, -0.345]]);
  const body = skinOf(
    rings,
    n,
    (j, k) => {
      const v = j / rings;
      const th = (k / n) * Math.PI * 2;
      const gap = 0.5 - 0.5 * Math.cos(th * arms); // 0 di lengan, 1 di tengah selaput
      const web = sstep(0.56, 1, v);
      const ridge = (1 - gap) ** 4 * sstep(0.5, 0.74, v) * 0.024; // lengannya menonjol di balik selaput
      const r = wide(v) * (1 - 0.13 * web * web * gap) + ridge;
      const y = high(v) + 0.085 * web * web * gap + ridge * 0.6;
      return [Math.sin(th) * r, y, Math.cos(th) * r * lerp(0.93, 1, web)];
    },
    (j, k) => {
      const v = j / rings;
      const gap = 0.5 - 0.5 * Math.cos((k / n) * Math.PI * 2 * arms);
      const head = [0.8, 0.27, 0.15];
      const web = [0.42, 0.1, 0.075];
      const arm = [0.88, 0.4, 0.27];
      const t = sstep(0.5, 0.9, v);
      return head.map((c, i) => lerp(c * (1.15 - 0.4 * sstep(0.1, 0.5, v)), lerp(arm[i], web[i], gap ** 0.5), t));
    },
    (j) => j / rings,
  );
  // Sirip telinga: daun tebal di sisi kepala, dikepakkan di shader (aPart = ±2 di pangkal … ±3 di ujung)
  const ear = (side: number) =>
    skinOf(
      14,
      16,
      (j, k) => {
        const v = j / 14;
        const th = (k / 16) * Math.PI * 2;
        const broad = 0.118 * Math.sin(Math.PI * (0.14 + 0.86 * v)) ** 0.62;
        return [side * (0.135 + v * 0.25), 0.185 + 0.02 * v + Math.sin(th) * 0.027 * (1 - v * 0.8), Math.cos(th) * broad - 0.03 * v];
      },
      (j) => [0.82, 0.3, 0.18].map((a) => a * (1 + 0.25 * (j / 14))),
      (j) => side * (2 + j / 14),
    );
  // Mata menonjol sedikit; kelopaknya sewarna kulit, bolanya gelap
  const eye = (side: number) => {
    const g = new THREE.SphereGeometry(0.037, 18, 14);
    g.deleteAttribute("uv");
    const p = g.getAttribute("position");
    const col: number[] = [];
    for (let i = 0; i < p.count; i++) {
      const open = sstep(0.5, 0.72, (p.getX(i) * side * 0.68 + p.getZ(i) * 0.73) / 0.037);
      col.push(...[0.62, 0.2, 0.12].map((c) => lerp(c, 0.02, open)));
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("aPart", new THREE.Float32BufferAttribute(new Array(p.count).fill(0.4), 1));
    return g.translate(side * 0.114, 0.052, 0.14);
  };
  return mergeGeometries([body, ear(1), ear(-1), eye(1), eye(-1)]);
}

export class Dumbo {
  readonly mesh: THREE.Mesh;
  private uniforms = { uBeat: { value: 0 }, uLamp: { value: 0 } };
  private seed = rand() * 40;

  constructor(geometry: THREE.BufferGeometry, readonly size: number) {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, color: new THREE.Color().setScalar(0.13), side: THREE.DoubleSide });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float aPart;\nuniform float uBeat;")
        .replace(
          "#include <beginnormal_vertex>",
          /* glsl */ `#include <beginnormal_vertex>
vec3 duP = position;
if (abs(aPart) > 1.5) {
  // Telinga mengepak seperti sayap: ujungnya tertinggal di belakang pangkalnya
  float side = sign(aPart), far = abs(aPart) - 2.0;
  float a = side * (0.62 * sin(uBeat - far * 0.9) + 0.12) * (0.35 + 0.65 * far);
  mat2 m = mat2(cos(a), sin(a), -sin(a), cos(a));
  vec2 joint = vec2(side * 0.135, 0.185);
  duP.xy = joint + m * (duP.xy - joint);
  objectNormal.xy = m * objectNormal.xy;
} else {
  // Selaput lengan mengembang & menguncup, gelombangnya turun dari kepala ke ujung lengan
  float web = smoothstep(0.45, 1.0, aPart);
  float open = sin(uBeat * 0.5 - aPart * 1.6);
  duP.xz *= 1.0 + web * (0.2 * open - 0.05);
  duP.y -= web * web * 0.07 * open;
}`,
        )
        .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed = duP;");
      shader.fragmentShader = softSkin(shader.fragmentShader);
    };
    mat.customProgramCacheKey = () => "dumbo-v1";
    this.mesh = new THREE.Mesh(geometry, mat);
    this.mesh.scale.setScalar(size);
    this.mesh.frustumCulled = false;
  }

  /** Mengambang pelan di sekitar `home`, sedikit terangkat tiap kepakan telinga */
  update(t: number, home: THREE.Vector3, lamp: number) {
    const k = t + this.seed;
    const beat = k * 2.5;
    this.uniforms.uBeat.value = beat;
    this.uniforms.uLamp.value = lamp;
    const drift = Math.sin(k * 0.09);
    this.mesh.position.set(
      home.x + drift * Math.min(1.1, Math.abs(home.x) * 0.3),
      home.y + Math.sin(k * 0.13) * 0.9 + (Math.sin(beat - 0.9) * 0.05 + Math.sin(beat * 0.5) * 0.04) * this.size,
      home.z + Math.cos(k * 0.07) * 0.8,
    );
    // Menghadap serong ke kamera, condong ke arah hanyutnya
    const way = Math.cos(k * 0.09);
    this.mesh.rotation.set(0.16 + 0.05 * Math.sin(beat * 0.5), -Math.sign(home.x) * 0.55 + way * 0.35, -way * 0.16 + 0.03 * Math.sin(k * 0.6));
  }
}

// ------------------------------------------------------------------ ikan siput Mariana

function snailfishGeometry() {
  // Kepala besar membulat, badan menyusut jadi ekor pipih. Panjang 1, kepala menghadap +z
  const wide = curve([[0, 0.004], [0.03, 0.055], [0.1, 0.095], [0.2, 0.102], [0.34, 0.075], [0.52, 0.036], [0.76, 0.013], [1, 0.003]]);
  const high = curve([[0, 0.004], [0.03, 0.05], [0.1, 0.092], [0.22, 0.114], [0.38, 0.094], [0.58, 0.058], [0.8, 0.03], [1, 0.006]]);
  const pink = [0.95, 0.62, 0.58];
  const pale = [0.95, 0.86, 0.88];
  const body = skinOf(
    30,
    16,
    (j, k) => {
      const s = (j / 30) ** 1.15;
      const th = (k / 16) * Math.PI * 2;
      return [Math.sin(th) * wide(s), Math.cos(th) * high(s) - 0.012 * sstep(0.3, 0.1, s), 0.5 - s];
    },
    (j, k) => {
      const s = (j / 30) ** 1.15;
      const under = 0.5 - 0.5 * Math.cos((k / 16) * Math.PI * 2);
      // Organnya terlihat dari balik kulit perut yang tipis
      const gut = Math.exp(-(((s - 0.25) / 0.07) ** 2)) * sstep(0.3, 0.8, under);
      return pale.map((v, i) => lerp(lerp(v, pink[i], sstep(0.6, 0.05, s) * 0.7), [0.75, 0.32, 0.26][i], gut * 0.75));
    },
  );
  // Sirip punggung & perut menyambung sampai ekor: selaput tipis di bidang tengah
  const veil = (dir: number) => {
    const m = 24;
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= m; i++) {
      const s = lerp(dir > 0 ? 0.24 : 0.36, 1, i / m);
      const root = dir * high(s) * 0.9;
      const tall = 0.062 * sstep(0, 0.16, i / m) * sstep(1.04, 0.6, i / m) + 0.004;
      pos.push(0, root, 0.5 - s, 0, root + dir * tall, 0.5 - s - 0.02);
      if (i < m) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(pos.map((_, i) => [0.5, 0.45, 0.48][i % 3]), 3));
    g.setAttribute("aPart", new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill(0), 1));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  // Sirip dada seperti kipas
  const fan = (side: number) => {
    const m = 9;
    const pos = [side * 0.085, -0.035, 0.32];
    const part = [0];
    const idx: number[] = [];
    for (let i = 0; i <= m; i++) {
      const a = lerp(-0.5, 1.75, i / m);
      const r = 0.13 * (0.75 + 0.25 * Math.sin((i / m) * Math.PI));
      pos.push(side * (0.085 + Math.cos(a) * r * 0.72), -0.045 - Math.max(0, Math.sin(a)) * r * 0.25, 0.32 - Math.sin(a) * r);
      part.push(side);
      if (i < m) idx.push(0, i + 1, i + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(pos.map((_, i) => [0.58, 0.5, 0.52][i % 3]), 3));
    g.setAttribute("aPart", new THREE.Float32BufferAttribute(part, 1));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const eye = (side: number) => {
    const g = new THREE.SphereGeometry(0.0115, 8, 6).translate(side * 0.066, 0.045, 0.415);
    g.deleteAttribute("uv");
    const count = g.getAttribute("position").count;
    g.setAttribute("color", new THREE.Float32BufferAttribute(new Array(count * 3).fill(0.01), 3));
    g.setAttribute("aPart", new THREE.Float32BufferAttribute(new Array(count).fill(0), 1));
    return g;
  };
  return mergeGeometries([body, veil(1), veil(-1), fan(1), fan(-1), eye(1), eye(-1)]);
}

type Fish = { side: number; far: number; y: number; long: number; pace: number; seed: number };

export class Snailfish {
  readonly mesh: THREE.InstancedMesh;
  private uniforms = { uTime: { value: 0 }, uLamp: { value: 0 } };
  private fish: Fish[];
  private dummy = new THREE.Object3D();
  private ahead = new THREE.Vector3();

  /** Tersebar dari ketinggian `top` sampai `bottom` */
  constructor(count: number, top: number, bottom: number) {
    this.fish = Array.from({ length: count }, (_, i) => ({
      side: i % 2 ? 1 : -1,
      far: 7.5 + rand() * 4.5,
      y: lerp(top, bottom, (i + 0.2 + rand() * 0.6) / count),
      long: 0.8 + rand() * 0.4,
      pace: 0.075 + rand() * 0.03,
      seed: rand() * 90,
    }));
    const geo = snailfishGeometry();
    geo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(this.fish.map((f) => f.seed)), 1));
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, color: new THREE.Color().setScalar(0.12), side: THREE.DoubleSide });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float aSeed;\nattribute float aPart;\nuniform float uTime;")
        .replace(
          "#include <begin_vertex>",
          /* glsl */ `#include <begin_vertex>
// Badan meliuk pelan seperti berudu, makin besar ke ekor; sirip dadanya mendayung
float sf = 0.5 - position.z;
transformed.x += sin(uTime * 3.4 + aSeed - sf * 7.5) * 0.085 * sf * sf + sin(uTime * 0.7 + aSeed) * 0.05 * sf;
transformed.y += abs(aPart) * sin(uTime * 2.1 + aSeed * 3.0) * 0.03;`,
        );
      shader.fragmentShader = softSkin(shader.fragmentShader);
    };
    mat.customProgramCacheKey = () => "snailfish-v1";
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.frustumCulled = false;
  }

  /** `half`: setengah lebar pandangan pada jarak 1 m. Mereka berputar pelan di sisi kiri & kanan layar */
  update(t: number, camZ: number, half: number, lamp: number) {
    this.uniforms.uTime.value = t;
    this.uniforms.uLamp.value = lamp;
    const d = this.dummy;
    const at = (f: Fish, k: number, o: THREE.Vector3) => {
      const a = k * f.pace + f.seed;
      const x = f.side * f.far * half * 0.66 + Math.cos(a) * Math.min(2.2, f.far * half * 0.4);
      return o.set(x, f.y + Math.sin(a * 1.3 + f.seed) * 0.9, camZ - f.far + Math.sin(a) * 1.6);
    };
    this.fish.forEach((f, i) => {
      at(f, t, d.position);
      d.lookAt(at(f, t + 0.8, this.ahead));
      d.scale.setScalar(f.long);
      d.updateMatrix();
      this.mesh.setMatrixAt(i, d.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ rantai bercahaya & udang kecil

const CHAIN_VERT = /* glsl */ `
attribute vec4 aBead; // letak di rantai 0..1, gantungan tentakel 0..1, besar, acak
uniform float uTime, uPx;
varying vec3 vGlow;
void main() {
  // Spiral longgar yang pelan-pelan berubah bentuk; ruas-ruasnya selalu tersambung
  float at = aBead.x, hang = aBead.y;
  float u = at * 15.0, k = uTime * 0.05;
  vec3 p = vec3(
    sin(u * 0.55 + k * 2.0) * (1.1 + 0.9 * sin(u * 0.21 + k)) + sin(u * 0.17 - k * 3.0) * 1.3,
    (0.5 - at) * 8.5 + sin(u * 0.62 + k * 2.6) * 0.7,
    cos(u * 0.55 + k * 2.0) * 1.2
  );
  // Tentakel halus menjuntai & terbawa arus
  p += vec3(sin(uTime * 0.4 + u * 2.0 + hang * 2.6) * 0.16 * hang, -hang * (0.35 + 0.5 * fract(u * 7.3)), cos(uTime * 0.33 + u * 1.7) * 0.1 * hang);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  // Gelombang cahaya merambat sepanjang rantai
  float wave = pow(0.5 + 0.5 * sin(at * 17.0 - uTime * 0.8), 3.0);
  vec3 blue = mix(vec3(0.08, 0.36, 1.0), vec3(0.4, 0.88, 1.0), aBead.w);
  vec3 col = mix(blue * (0.25 + 1.0 * wave), mix(vec3(0.3, 0.4, 1.0), vec3(1.0, 0.42, 0.5), aBead.w) * (0.28 + 0.4 * wave), step(0.001, hang));
  vGlow = col * smoothstep(0.0, 0.05, at) * smoothstep(1.0, 0.93, at);
  gl_PointSize = clamp(uPx * aBead.z / -mv.z, 1.5, 40.0);
  gl_Position = projectionMatrix * mv;
}
`;

const CHAIN_FRAG = /* glsl */ `
varying vec3 vGlow;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float soft = smoothstep(1.0, 0.0, r);
  gl_FragColor = vec4(vGlow * (soft * soft * 0.6 + 0.8 * smoothstep(0.42, 0.0, r)), 1.0);
}
`;

export class Siphonophore {
  readonly points: THREE.Points;
  private material: THREE.ShaderMaterial;

  /** `units`: jumlah ruas; tiap ruas = satu manik terang, batang tipis di antaranya, dan satu tentakel */
  constructor(units: number) {
    const beads: number[] = [];
    for (let i = 0; i < units; i++) {
      const at = i / (units - 1);
      const tone = rand();
      beads.push(at, 0, 0.17 + rand() * 0.07, tone);
      for (let k = 1; k <= 4; k++) beads.push(at + k / 5 / units, 0, 0.055, tone);
      const long = 4 + Math.floor(rand() * 5);
      for (let k = 1; k <= long; k++) beads.push(at, k / 8, k === long ? 0.075 : 0.042, rand());
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array((beads.length / 4) * 3), 3));
    g.setAttribute("aBead", new THREE.Float32BufferAttribute(beads, 4));
    this.material = new THREE.ShaderMaterial({
      vertexShader: CHAIN_VERT,
      fragmentShader: CHAIN_FRAG,
      uniforms: { uTime: { value: 0 }, uPx: { value: 1000 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(g, this.material);
    this.points.frustumCulled = false;
  }

  /** `px`: tinggi benda 1 m pada jarak 1 m, dalam piksel kanvas */
  update(t: number, px: number) {
    const u = this.material.uniforms;
    u.uTime.value = t;
    u.uPx.value = px;
  }
}

function amphipodGeometry() {
  // Badan melengkung seperti koma, panjang 1, kaki-kaki halus di bawahnya
  const bow = (s: number) => [0, -Math.sin(s * 2.3) * 0.16 + 0.1, 0.46 - s * 0.92];
  const body = skinOf(
    9,
    7,
    (j, k) => {
      const s = j / 9;
      const th = (k / 7) * Math.PI * 2;
      const r = 0.13 * Math.sin(Math.PI * (0.08 + 0.9 * s)) ** 0.6 * (1 - 0.45 * s);
      const [x, y, z] = bow(s);
      return [x + Math.sin(th) * r * 0.62, y + Math.cos(th) * r, z];
    },
    (_j, k) => (k % 7 < 2 ? [0.7, 0.62, 0.56] : [0.62, 0.5, 0.44]),
  );
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < 6; i++) {
    const [, y, z] = bow(0.16 + i * 0.11);
    const n = pos.length / 3;
    pos.push(-0.02, y - 0.05, z, 0.02, y - 0.05, z - 0.03, i % 2 ? 0.06 : -0.06, y - 0.3, z - 0.07);
    idx.push(n, n + 1, n + 2);
  }
  const legs = new THREE.BufferGeometry();
  legs.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  legs.setAttribute("color", new THREE.Float32BufferAttribute(pos.map(() => 0.5), 3));
  legs.setAttribute("aPart", new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill(1), 1));
  legs.setIndex(idx);
  legs.computeVertexNormals();
  return mergeGeometries([body, legs]);
}

/** Mengitari satu titik (nyala lentera); jalurnya dihitung di shader */
export class Amphipods {
  readonly mesh: THREE.InstancedMesh;
  private uniforms = { uTime: { value: 0 } };

  constructor(count: number) {
    const geo = amphipodGeometry();
    const seed = new Float32Array(count * 4);
    for (let i = 0; i < count * 4; i++) seed[i] = rand();
    geo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seed, 4));
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, color: 0x55504c, emissive: 0x2a1408, side: THREE.DoubleSide });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          /* glsl */ `#include <common>
attribute vec4 aSeed;
uniform float uTime;
vec3 amWay(float t) {
  float a = t * (0.35 + 0.5 * aSeed.x) * (aSeed.y > 0.5 ? 1.0 : -1.0) + aSeed.y * 40.0;
  float r = 0.45 + 1.5 * aSeed.z * aSeed.z + 0.25 * sin(t * 0.7 + aSeed.w * 30.0);
  return vec3(cos(a) * r, (aSeed.w - 0.62) * 1.9 + 0.22 * sin(t * 0.9 + aSeed.x * 50.0) + 0.1 * sin(t * 2.3 + aSeed.z * 20.0), sin(a) * r);
}`,
        )
        .replace(
          "#include <beginnormal_vertex>",
          /* glsl */ `#include <beginnormal_vertex>
vec3 amP = amWay(uTime);
vec3 amF = normalize(amWay(uTime + 0.12) - amP + vec3(0.0, 1e-4, 0.0));
vec3 amR = normalize(cross(vec3(0.0, 1.0, 0.0), amF));
mat3 amM = mat3(amR, cross(amF, amR), amF);
objectNormal = amM * objectNormal;`,
        )
        .replace(
          "#include <begin_vertex>",
          // Berenang tersentak-sentak dengan mengibaskan ekornya
          "#include <begin_vertex>\ntransformed.y += sin(uTime * 13.0 + aSeed.x * 40.0) * 0.12 * max(0.0, -position.z) * step(0.35, aSeed.z);\ntransformed = amP + amM * transformed * (0.07 + 0.06 * aSeed.x);",
        );
    };
    mat.customProgramCacheKey = () => "amphipod-v1";
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    const id = new THREE.Matrix4();
    for (let i = 0; i < count; i++) this.mesh.setMatrixAt(i, id);
    this.mesh.frustumCulled = false;
  }

  update(t: number) {
    this.uniforms.uTime.value = t;
  }
}
