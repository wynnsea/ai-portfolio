/*
 * Dasar laut. Ada dua, dipakai bergantian menurut halamannya (ocean-scene.ts):
 * - Trench: Palung Mariana di homepage & 404. Dataran abisal di kedalaman 6.000 m terbelah, lalu dinding batu berundak turun
 *   sampai dasar palung (y −163) tempat lentera batu (tōrō) menyala
 * - Plain: dataran landai untuk halaman lain, dipindah-pindah ke dasar halamannya
 * Keduanya memakai material yang sama: batu & lumpur bertekstur, disinari lampu selam, makin jauh makin biru, lalu hilang ke
 * warna air yang persis sama dengan latar (WATER_GLSL).
 * Di depan kamera, pasirnya digores "Let's talk" (penutup semua halaman yang punya footer kontak): lihat Ground.write.
 */

import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RIM_Y, SEABED_Y } from "@/components/ocean/dive";
import { rand } from "@/components/ocean/life";
import { WATER_GLSL } from "@/components/ocean/ocean-shader";
import { loadTexture } from "@/components/ocean/texture";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const sstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// ------------------------------------------------------------------ noise

function hash2(i: number, j: number) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Noise halus 0..1. `wrap` > 0 = berulang tiap sekian kotak (untuk tekstur yang tepinya menyambung) */
function noise2(x: number, y: number, wrap = 0) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const fx = x - i;
  const fy = y - j;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const h = (a: number, b: number) => (wrap ? hash2(((a % wrap) + wrap) % wrap, ((b % wrap) + wrap) % wrap) : hash2(a, b));
  return lerp(lerp(h(i, j), h(i + 1, j), ux), lerp(h(i, j + 1), h(i + 1, j + 1), ux), uy);
}

const fbm = (x: number, y: number, octaves = 4) => {
  let v = 0;
  let a = 0.5;
  for (let o = 0; o < octaves; o++) {
    v += noise2(x + o * 17.3, y - o * 9.1) * a;
    x *= 2.07;
    y *= 2.07;
    a *= 0.5;
  }
  return v / (1 - 0.5 ** octaves);
};

/** Butiran batu & lumpur: tinggi kasar (R) dan bintik (G). Satu tekstur kecil yang diulang jauh lebih ringan daripada noise per piksel */
export function* grainTexture(size = 128): Generator<undefined, THREE.Texture> {
  const px = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0;
      let g = 0;
      for (let o = 0; o < 5; o++) {
        const f = 4 << o;
        const u = (x / size) * f;
        const v = (y / size) * f;
        // Punggungan tajam seperti batu retak, bukan awan
        r += (1 - Math.abs(2 * noise2(u, v + o * 64, f) - 1)) * 0.5 ** (o + 1);
        g += noise2(u + o * 64, v, f) * 0.5 ** (o + 1);
      }
      px.set([r * 263, g * 263, 0, 255], (y * size + x) * 4);
    }
    if (y % 32 === 31) yield;
  }
  const tex = new THREE.DataTexture(px, size, size);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// ------------------------------------------------------------------ material

export type WaterUniforms = { uDay: { value: number }; uLamp: { value: number }; uLampDir: { value: THREE.Vector3 } };

/** Tengah tulisan di pasir: sejauh ini di depan kamera (m). Di sana pasirnya lebih rata dan tidak ada batu */
const WRITING = 5.9;
/** Setengah ukuran satu ubin kata di tekstur, dan setengah lebar tulisan tiap katanya, dalam tinggi huruf kecil */
const TILE = [2.4, 1.317];
const WORDS = [1.97, 1.755];

/** Naik-turunnya pasir (0..1) di titik ini: hampir rata di sekitar tulisan */
const relief = (x: number, z: number, camZ: number) => 1 - 0.85 * Math.exp(-(((x / 4.4) ** 2 + ((z - camZ + WRITING) / 3.2) ** 2) ** 2));
/** Benda yang jatuh di atas atau di depan tulisan digeser ke belakangnya */
const clearOf = <T extends Spot>(spot: T, camZ: number): T => (Math.abs(spot.x) < 3.8 && spot.z > camZ - 8.4 ? { ...spot, z: spot.z - 6 } : spot);

/** Yang dipakai bersama semua benda di dasar laut */
export class Ground {
  readonly uniforms;

  constructor(water: WaterUniforms, grain: THREE.Texture) {
    this.uniforms = {
      ...water,
      uGrain: { value: grain },
      /** Letak nyala lentera & kekuatannya */
      uFlame: { value: new THREE.Vector4(0, -1e4, 0, 0) },
      /** Goresan "Let's talk": kemiringan pasirnya (R ke samping, G ke arah kamera) dan tingginya (B). Satu kata per baris */
      uScrawl: { value: new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1) as THREE.Texture },
      /** Tiap kata: tengah (x, z) dan setengah ukuran ubinnya (m) */
      uWords: { value: [new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(0, 0, 1, 1)] },
      /** 0 = halaman tanpa tulisan */
      uWritten: { value: 1 },
    };
    this.uniforms.uScrawl.value.needsUpdate = true;
    loadTexture("/images/sea/lets-talk.webp").then(
      (tex) => (this.uniforms.uScrawl.value = tex),
      (err) => console.warn("[ocean]", err),
    );
  }

  /**
   * Letak tulisannya menurut setengah lebar pandangan pada jarak 1 m: sebaris di layar lebar, dua baris di layar tegak. Hurufnya
   * dipanjangkan menjauhi kamera karena pasirnya dipandang miring. `vh` = tinggi layar (px): di layar pendek tulisannya sedikit
   * lebih jauh supaya tidak tertutup dock.
   */
  write(half: number, camZ: number, vh: number) {
    const [a, b] = this.uniforms.uWords.value;
    const [lets, talk] = WORDS;
    /** Setengah lebar pasir yang terlihat di jarak ini: kameranya 3 m di atas dasar dan menunduk 0,32 radian */
    const reach = (z: number) => half * (z * 0.95 + 0.94);
    const place = (word: THREE.Vector4, x: number, z: number, u: number) => word.set(x * u, camZ - z, TILE[0] * u, TILE[1] * u * 1.42);
    if (half < 0.26) {
      const u = Math.min(0.42, (reach(WRITING - 1.3) * 0.76) / talk);
      const near = WRITING - 0.4;
      place(a, -0.02, near + u * 3.9, u);
      place(b, -0.12, near, u);
    } else {
      const gap = 0.6;
      const mid = WRITING + Math.max(0, 900 - vh) * 0.0014;
      const u = Math.min(0.56, (reach(mid - 1) * 1.6) / (lets * 2 + talk * 2 + gap));
      place(a, -talk - gap / 2, mid, u);
      place(b, lets + gap / 2, mid + 0.06, u);
    }
  }

  /**
   * `melt`: dataran di laut yang masih terkena cahaya memudar jadi tembus pandang di kejauhan, bukan ke warna airnya. Latar di
   * sana penuh berkas cahaya, jadi satu warna kabut apa pun meninggalkan garis tepi.
   */
  material(kind: "ground" | "stone", melt = false) {
    const mat = new THREE.MeshLambertMaterial({ transparent: melt });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vGround;\nvarying vec3 vGroundN;\nvarying vec4 vClip;")
        .replace(
          "#include <fog_vertex>",
          `#include <fog_vertex>
vGround = (modelMatrix * vec4(transformed, 1.0)).xyz;
vGroundN = inverseTransformDirection(transformedNormal, viewMatrix);
vClip = gl_Position;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          /* glsl */ `#include <common>
${WATER_GLSL}
uniform sampler2D uGrain;
uniform vec4 uFlame;
uniform sampler2D uScrawl;
uniform vec4 uWords[2];
uniform float uWritten;
varying vec3 vGround;
varying vec3 vGroundN;
varying vec4 vClip;
// Tekstur diproyeksikan dari tiga arah, jadi tidak melar di dinding tegak
vec2 grain(vec3 p, vec3 w) {
  return texture2D(uGrain, p.zy).rg * w.x + texture2D(uGrain, p.xz).rg * w.y + texture2D(uGrain, p.xy).rg * w.z;
}
// Kemiringan (x, z) dan tinggi pasir yang digores
vec3 scrawl(vec2 p) {
  vec3 mark = vec3(0.0);
  vec2 dx = dFdx(p), dy = dFdy(p);
  for (int i = 0; i < 2; i++) {
    vec2 size = uWords[i].zw * 2.0;
    vec2 at = (p - uWords[i].xy) / size + 0.5;
    if (at.x < 0.0 || at.y < 0.0 || at.x > 1.0 || at.y > 1.0) continue;
    vec2 half2 = vec2(1.0, 0.5);
    mark += textureGrad(uScrawl, (at + vec2(0.0, float(i))) * half2, dx / size * half2, dy / size * half2).rgb - 0.5;
  }
  return mark * vec3(3.64, 3.64, 2.8) * uWritten;
}`,
        )
        .replace(
          "#include <color_fragment>",
          /* glsl */ `#include <color_fragment>
vec3 gN = normalize(vGroundN);
vec3 gW = pow(abs(gN), vec3(4.0));
gW /= gW.x + gW.y + gW.z;
vec2 gBig = grain(vGround * 0.085, gW), gMid = grain(vGround * 0.31, gW), gFine = grain(vGround * 1.3, gW);
// Lumpur mengendap di bagian datar, batunya tersingkap di tebing
float gMud = ${kind === "ground" ? "smoothstep(0.5, 0.86, gN.y + (gBig.g - 0.5) * 0.5)" : "0.25 * smoothstep(0.4, 0.9, gN.y)"};
${
  kind === "ground"
    ? `float gStrata = 0.5 + 0.5 * sin(vGround.y * 1.7 + gBig.g * 7.0 + gMid.r * 2.0);
vec3 gRock = vec3(0.17, 0.166, 0.166) * (0.35 + 0.95 * gMid.r) * (0.6 + 0.8 * gBig.r) * (0.8 + 0.3 * gStrata);`
    : "vec3 gRock = vec3(0.2, 0.2, 0.195) * (0.55 + 0.6 * gFine.r) * (0.75 + 0.4 * gMid.g);"
}
vec3 gSilt = vec3(0.3, 0.275, 0.225) * (0.62 + 0.4 * gMid.g + 0.3 * gBig.g) * (0.86 + 0.28 * gFine.g);
diffuseColor.rgb = mix(gRock, gSilt, gMud);
float gHigh = ${kind === "ground" ? "mix(gBig.r * 1.5 + gMid.r * 0.5 + gFine.r * 0.11, gMid.g * 0.2 + gFine.g * 0.05, gMud)" : "gMid.g * 0.12 + gFine.r * 0.05"};
// Dasar goresannya terlindung cahaya, gundukan di tepinya lebih terang
vec3 gMark = ${kind === "ground" ? "scrawl(vGround.xz)" : "vec3(0.0)"};
diffuseColor.rgb *= 1.0 - 0.56 * smoothstep(0.0, 0.24, -gMark.z) + 0.55 * smoothstep(0.0, 0.1, gMark.z);`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          /* glsl */ `#include <normal_fragment_maps>
{
  vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
  vec3 rx = cross(dy, normal), ry = cross(normal, dx);
  float det = dot(dx, rx);
  normal = normalize(abs(det) * normal - sign(det) * (dFdx(gHigh) * rx + dFdy(gHigh) * ry));
}
vec3 gFlat = normal;
normal = normalize(normal - (viewMatrix * vec4(gMark.x, 0.0, gMark.y, 0.0)).xyz * 0.55);`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          /* glsl */ `#include <emissivemap_fragment>
{
  vec3 to = uFlame.xyz - vGround;
  float far = length(to);
  vec3 cut = normalize(inverseTransformDirection(gFlat, viewMatrix) - vec3(gMark.x, 0.0, gMark.y));
  float facing = clamp(dot(cut, to / far) * 0.75 + 0.25, 0.0, 1.0);
  totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.5, 0.2) * uFlame.w * facing * exp(-far * 0.16) / (0.6 + far * far * 0.22);
}`,
        )
        .replace(
          "#include <opaque_fragment>",
          /* glsl */ `#include <opaque_fragment>
// Air menyerap merah lebih dulu: yang dekat kecokelatan, yang jauh kebiruan
gl_FragColor.rgb *= exp(-vFogDepth * vec3(0.062, 0.014, 0.006));
float gHaze = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
${
  melt
    ? "gl_FragColor.a *= 1.0 - gHaze;"
    : "gl_FragColor.rgb = mix(gl_FragColor.rgb, waterBody(-cameraPosition.y, normalize(vGround - cameraPosition)), gHaze) * vignette(vClip.xy / vClip.w);"
}`,
        )
        .replace("#include <fog_fragment>", "");
    };
    mat.customProgramCacheKey = () => `ground-v2-${kind}-${melt}`;
    return mat;
  }
}

// ------------------------------------------------------------------ benda di dasar

/** Batu halus berlekuk; bagian bawahnya dipipihkan karena terbenam di lumpur */
function rockGeometry(seed: number, detail: number) {
  const ico = new THREE.IcosahedronGeometry(1, detail);
  ico.deleteAttribute("normal");
  ico.deleteAttribute("uv");
  const g = mergeVertices(ico, 1e-4); // titik kembar digabung supaya halus, tanpa retak
  const p = g.getAttribute("position");
  const v = new THREE.Vector3();
  for (let k = 0; k < p.count; k++) {
    v.fromBufferAttribute(p, k);
    const n = noise2(v.x * 1.6 + seed * 3 + 40, v.z * 1.6 + v.y * 1.3 + 40) * 0.55 + noise2(v.x * 5 + seed + 40, v.y * 5 - v.z + 40) * 0.15;
    v.multiplyScalar(0.7 + n);
    p.setXYZ(k, v.x * 1.15, Math.max(v.y, -0.3) * 0.62, v.z);
  }
  g.computeVertexNormals();
  return g;
}

type Spot = { x: number; z: number; size: number };

/** Batu-batu di titik yang ditentukan, digabung jadi satu benda */
function rocks(spots: Spot[], heightAt: (x: number, z: number) => number) {
  const kinds = [0, 1, 2, 3].map((i) => rockGeometry(i, 4));
  return mergeGeometries(
    spots.map(({ x, z, size }, i) => {
      const g = kinds[i % kinds.length].clone();
      g.rotateY(rand() * 6);
      g.scale(size, size * (0.8 + rand() * 0.5), size);
      return g.translate(x, heightAt(x, z) + size * 0.16, z);
    }),
  );
}

/** Pena laut: tangkai tipis dengan polip bercahaya biru redup di ujungnya (bioluminesensi) */
function seaPens(spots: Spot[], heightAt: (x: number, z: number) => number, glow: THREE.Material) {
  const stalks: THREE.BufferGeometry[] = [];
  const polyps: THREE.BufferGeometry[] = [];
  for (const { x, z, size } of spots) {
    const stalk = new THREE.CylinderGeometry(0.008, 0.014, 0.5, 5).translate(0, 0.25, 0);
    const polyp = new THREE.SphereGeometry(0.035, 8, 7).scale(0.7, 2.4, 0.7).translate(0, 0.52, 0);
    const place = new THREE.Matrix4().compose(
      new THREE.Vector3(x, heightAt(x, z), z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler((rand() - 0.5) * 0.35, 0, (rand() - 0.5) * 0.35)),
      new THREE.Vector3().setScalar(size),
    );
    stalks.push(stalk.applyMatrix4(place));
    polyps.push(polyp.applyMatrix4(place));
  }
  const stem = new THREE.MeshLambertMaterial({ color: new THREE.Color(0.05, 0.045, 0.04) });
  return [new THREE.Mesh(mergeGeometries(stalks), stem), new THREE.Mesh(mergeGeometries(polyps), glow)];
}

/** Lentera batu (tōrō): penghubung dengan lentera kertas di permukaan */
function stoneLantern(stone: THREE.Material, flame: THREE.Material) {
  const toro = new THREE.Group();
  const parts: THREE.BufferGeometry[] = [];
  const add = (geo: THREE.BufferGeometry, y: number, x = 0, z = 0) => parts.push(geo.translate(x, y, z));
  add(new THREE.CylinderGeometry(0.42, 0.5, 0.18, 6), 0.09);
  add(new THREE.CylinderGeometry(0.13, 0.16, 0.9, 10), 0.63);
  add(new THREE.CylinderGeometry(0.36, 0.3, 0.16, 6), 1.15);
  // Rangka di sekeliling ruang api
  for (const [x, z] of [[0.2, 0.2], [-0.2, 0.2], [0.2, -0.2], [-0.2, -0.2]]) add(new THREE.BoxGeometry(0.08, 0.36, 0.08), 1.4, x, z);
  add(new THREE.ConeGeometry(0.62, 0.36, 4).rotateY(Math.PI / 4), 1.76);
  add(new THREE.SphereGeometry(0.09, 10, 8), 2.0);
  toro.add(new THREE.Mesh(mergeGeometries(parts), stone));
  toro.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.42).translate(0, 1.4, 0), flame));
  toro.rotation.set(0.04, 0.5, -0.06);
  toro.scale.setScalar(1.1);
  return toro;
}

/** Yang sama di kedua dasar laut: nyala lentera, polip yang berdenyut, dan materialnya */
abstract class SeaFloor {
  readonly group = new THREE.Group();
  protected flame = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.55, 0.22) });
  protected glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.18, 0.6, 0.85) });
  protected toro!: THREE.Group;
  /** Tengah nyala lentera */
  readonly light = new THREE.Vector3();

  constructor(protected ground: Ground) {}

  /** Letak lentera: selalu di sisi kanan layar, juga di layar tegak yang sempit. `half` = setengah lebar pandangan pada jarak 1 m */
  protected lanternX(half: number) {
    return Math.min(2.6, half * 6.2);
  }

  protected placeLantern(x: number, z: number, y: number, stone: THREE.Material) {
    this.toro = stoneLantern(stone, this.flame);
    this.toro.position.set(x, y - 0.05, z);
    this.light.set(x, y + 1.5, z);
    this.group.add(this.toro);
  }

  /** Nyala lentera & polip berdenyut pelan */
  update(t: number) {
    const fire = 1 + Math.sin(t * 2.3) * 0.12 + Math.sin(t * 7.1) * 0.05;
    this.flame.color.setRGB(2.3 * fire, 1.25 * fire, 0.5 * fire);
    const beat = 0.6 + Math.sin(t * 0.8) * 0.25;
    this.glow.color.setRGB(0.18 * beat, 0.6 * beat, 0.85 * beat);
    const f = this.ground.uniforms.uFlame.value;
    f.set(this.light.x, this.light.y + this.group.position.y, this.light.z, 2.6 * fire);
  }
}

/** Ketinggian dataran, relatif terhadap dasarnya */
const plainHeight = (x: number, z: number) =>
  (fbm(x * 0.06 + 50, z * 0.06 + 50) - 0.5) * 4.2 + Math.sin(x * 0.9 + noise2(x * 0.2 + 50, z * 0.2 + 50) * 3) * 0.05;

/** Dataran landai di akhir halaman selain homepage */
export class Plain extends SeaFloor {
  *build(camZ: number, half: number): Generator<undefined> {
    const heightAt = (x: number, z: number) => plainHeight(x, z) * relief(x, z, camZ);
    const size = 170;
    const geo = new THREE.PlaneGeometry(size, size, 128, 128);
    geo.rotateX(-Math.PI / 2).translate(0, 0, camZ - 30);
    const p = geo.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      p.setY(i, heightAt(p.getX(i), p.getZ(i)));
      if (i % 6000 === 5999) yield;
    }
    geo.computeVertexNormals();
    const land = new THREE.Mesh(geo, this.ground.material("ground", true));
    land.renderOrder = -500; // sebelum ubur-ubur & partikel yang juga transparan
    this.group.add(land);
    yield;
    const stone = this.ground.material("stone");
    const spread = (n: number, wide: number, near: number, deep: number, size: () => number): Spot[] =>
      Array.from({ length: n }, () => clearOf({ x: (rand() - 0.5) * wide, z: camZ - near - rand() * deep, size: size() }, camZ));
    this.group.add(new THREE.Mesh(rocks(spread(14, 34, 4, 30, () => 0.3 + rand() * 1.4), heightAt), stone));
    yield;
    this.group.add(...seaPens(spread(22, 24, 3, 24, () => 0.6 + rand() * 1.1), heightAt, this.glow));
    const x = this.lanternX(half);
    this.placeLantern(x, camZ - 10, heightAt(x, camZ - 10), stone);
    yield;
  }
}

/** Setengah lebar dasar palung (m) */
const FLOOR = 6.6;
/** Penampang dinding palung dari tepi dasarnya ke bibirnya: [menjauhi tengah, naik]. Tebing curam berselang teras berlumpur */
const WALL: [number, number][] = [
  [0, 0], [0.9, 0.9], [1.7, 3.2], [2.0, 9], [3.3, 10.4], [3.6, 17.5], [4.8, 19], [5.1, 27], [6.2, 28.4], [6.5, 36], [7.5, 38.2], [8.0, 42.6],
];

/** Palung Mariana, memanjang menjauhi kamera dan berkelok supaya ujungnya hilang di balik dinding */
export class Trench extends SeaFloor {
  private land!: THREE.Mesh;
  private camZ = 0;

  /** Layar sempit: palungnya ikut menyempit supaya kedua dindingnya tetap terlihat */
  static squeeze = (half: number) => clamp(half / 0.5, 0.3, 1);
  fit(half: number) {
    this.land.scale.x = Trench.squeeze(half);
  }

  private bend(z: number) {
    const far = Math.max(0, this.camZ - z);
    return (Math.sin(far * 0.052 + 0.5) - 0.48) * 9 * sstep(8, 46, far);
  }

  /** Ketinggian lumpur di dasar palung */
  private floorHeight = (x: number, z: number) => SEABED_Y + (fbm(x * 0.09 + 80, z * 0.09 + 80) - 0.5) * 1.7 * relief(x, z, this.camZ);
  /** Dataran abisal di atas bibir palung */
  private rimHeight = (x: number, z: number) => RIM_Y + (fbm(x * 0.07 + 20, z * 0.07 + 20) - 0.5) * 3 + Math.max(0, Math.abs(x) - 24) * 0.05;

  /** Titik dinding: `side` ±1, `f` 0 (tepi dasar) … 1 (bibir) */
  private wall(side: number, f: number, z: number, out: THREE.Vector3) {
    const at = f * (WALL.length - 1);
    const i = Math.min(WALL.length - 2, Math.floor(at));
    const k = at - i;
    const key = side * 31 + 100;
    // Teras melebar, menyempit, dan naik-turun sepanjang palung
    const joint = (n: number) => [
      WALL[n][0] + (noise2(z * 0.075 + n * 7.7 + 60, key) - 0.5) * 2.6 * Math.min(1, n),
      WALL[n][1] + (noise2(z * 0.05 + n * 3.1 + 60, key + 9) - 0.5) * 4.4 * Math.min(1, n * 0.5) * (n === WALL.length - 1 ? 0.2 : 1),
    ];
    const a = joint(i);
    const b = joint(i + 1);
    const y = lerp(a[1], b[1], k);
    // Ceruk tegak & tonjolan di tebingnya
    const rough = (fbm(z * 0.13 + 70, y * 0.045 + key, 4) - 0.5) * 5.5 + (fbm(z * 0.5 + 70, y * 0.4 + key, 3) - 0.5) * 1.5;
    const x = FLOOR + lerp(a[0], b[0], k) + rough * sstep(0, 0.12, f) * (1 - 0.6 * sstep(0.92, 1, f));
    return out.set(side * x + this.bend(z), SEABED_Y + y, z);
  }

  *build(camZ: number, half: number): Generator<undefined> {
    this.camZ = camZ;
    const [near, far] = [camZ + 14, camZ - 86];
    const rows = 128;
    const climb = 44; // titik di tiap dinding
    const base = 7; // titik di tiap sisi dasar
    const land = 8; // titik di tiap dataran
    const mid = base + climb + land;
    const n = mid * 2 + 1;
    const pos = new Float32Array((rows + 1) * n * 3);
    const v = new THREE.Vector3();
    const foot = new THREE.Vector3();
    for (let j = 0; j <= rows; j++) {
      const z = lerp(near, far, (j / rows) ** 1.25);
      for (let i = 0; i < n; i++) {
        const d = i - mid;
        const side = Math.sign(d) || 1;
        const k = Math.abs(d);
        if (k <= base) {
          this.wall(side, 0, z, foot);
          const x = lerp(this.bend(z), foot.x, k / base);
          v.set(x, lerp(this.floorHeight(x, z), foot.y + 0.4, sstep(0.7, 1, k / base)), z);
        } else if (k <= base + climb) {
          this.wall(side, (k - base) / climb, z, v);
          if (k === base + climb) v.y = this.rimHeight(v.x, z);
        } else {
          this.wall(side, 1, z, foot);
          const away = ((k - base - climb) / land) ** 2 * 60 + (k - base - climb) * 0.7;
          const x = foot.x + side * away;
          v.set(x, this.rimHeight(x, z), z);
        }
        v.toArray(pos, (j * n + i) * 3);
      }
      if (j % 16 === 15) yield;
    }
    const idx: number[] = [];
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < n - 1; i++) {
        const a = j * n + i;
        idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    this.land = new THREE.Mesh(geo, this.ground.material("ground"));
    this.group.add(this.land);
    this.fit(half);
    yield;

    const thin = Trench.squeeze(half);
    const floorAt = (x: number, z: number) => this.floorHeight(x / thin, z);
    const stone = this.ground.material("stone");
    // Runtuhan tebing di kaki dinding, beberapa batu kecil di tengah
    const fallen = Array.from({ length: 16 }, (_, i): Spot => {
      const z = camZ - 5 - rand() * 30;
      const edge = i % 4 ? (i % 2 ? 1 : -1) * (4.6 + rand() * 2.6) : (rand() - 0.5) * 7;
      return clearOf({ x: (this.bend(z) + edge) * thin, z, size: (i % 4 ? 0.45 + rand() * 1.1 : 0.2 + rand() * 0.3) * Math.sqrt(thin) }, camZ);
    });
    this.group.add(new THREE.Mesh(rocks(fallen, floorAt), stone));
    yield;
    // Di bibir palung: pena laut. Mereka tidak hidup lebih dalam dari ini
    const pens = Array.from({ length: 36 }, (_, i): Spot => {
      const side = i % 2 ? 1 : -1;
      const z = camZ - 7 - rand() * 26;
      this.wall(side, 1, z, foot);
      return { x: (foot.x + side * (0.3 + rand() * 6)) * thin, z, size: 1.6 + rand() * 1.8 };
    });
    this.group.add(...seaPens(pens, (x, z) => this.rimHeight(x / thin, z), this.glow));
    const x = this.lanternX(half);
    this.placeLantern(x, camZ - 10, floorAt(x, camZ - 10), stone);
    yield;
  }
}
