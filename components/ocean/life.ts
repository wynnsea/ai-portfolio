/*
 * Kehidupan & benda di laut (selain lumba-lumba/paus di cetacean.ts dan ubur-ubur di jelly.ts). Semua dibuat prosedural dan murah:
 * - FishSchool: gerombolan ikan (InstancedMesh, satu draw call), berputar seperti bola umpan, ekor dikibaskan di shader
 * - MarineSnow: partikel organik melayang + kilau bioluminesensi, membungkus kamera (tak terbatas)
 * - Bubbles: gelembung naik saat kamera menembus permukaan
 * - Splash: cipratan & riak saat lumba-lumba keluar/masuk air (hero)
 * Dasar laut & palung ada di seabed.ts, penghuni laut dalam di deep-life.ts.
 */

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Acak yang sama tiap kunjungan */
export const rand = (() => {
  let s = 1337;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
})();

// ------------------------------------------------------------------ ikan

function fishGeometry() {
  // Badan ramping (sarden) + sirip ekor bercabang, kepala menghadap +z
  const len = 0.24;
  const rings = 14;
  const seg = 10;
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const radius = (s: number) => Math.max(0.003, Math.sin(Math.PI * Math.pow(s, 0.75)) * 0.032 * (1 - s * 0.45));
  for (let j = 0; j <= rings; j++) {
    const s = j / rings;
    const r = radius(s);
    const z = len / 2 - s * len;
    for (let k = 0; k < seg; k++) {
      const th = (k / seg) * Math.PI * 2;
      const y = Math.cos(th) * r * 1.25;
      const x = Math.sin(th) * r * 0.62;
      pos.push(x, y, z);
      const v = Math.cos(th);
      // Punggung biru-hijau gelap, sisi & perut perak
      const c = v > 0.35 ? [0.02, 0.06, 0.08] : [0.55, 0.6, 0.64];
      col.push(...c);
    }
  }
  for (let j = 0; j < rings; j++) {
    for (let k = 0; k < seg; k++) {
      const a = j * seg + k;
      const b = j * seg + ((k + 1) % seg);
      const c = (j + 1) * seg + k;
      const d = (j + 1) * seg + ((k + 1) % seg);
      idx.push(a, b, c, b, d, c);
    }
  }
  const body = new THREE.BufferGeometry();
  body.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  body.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  body.setIndex(idx);
  body.computeVertexNormals();
  const tz = -len / 2;
  // Ekor: dua segitiga tipis membentuk cabang
  const tail = new THREE.BufferGeometry();
  const tp = [0, 0, tz + 0.01, 0, 0.045, tz - 0.05, 0, 0.004, tz - 0.03, 0, 0, tz + 0.01, 0, -0.004, tz - 0.03, 0, -0.045, tz - 0.05];
  tail.setAttribute("position", new THREE.Float32BufferAttribute(tp, 3));
  tail.setAttribute("color", new THREE.Float32BufferAttribute(new Array(18).fill(0).map((_, i) => [0.3, 0.36, 0.4][i % 3]), 3));
  tail.setIndex([0, 1, 2, 3, 4, 5]);
  tail.computeVertexNormals();
  return mergeGeometries([body, tail]);
}

export class FishSchool {
  mesh: THREE.InstancedMesh;
  private params: { r: number; h: number; phase: number; speed: number; wob: number }[] = [];
  private dummy = new THREE.Object3D();
  private prev: THREE.Vector3[] = [];
  private uniforms = { uTime: { value: 0 } };
  center = new THREE.Vector3();

  /** `lights`: ikan lentera, perutnya berkedip kebiruan bergantian */
  constructor(count: number, tint: THREE.ColorRepresentation, private radius = 3.2, lights = false) {
    const geo = fishGeometry();
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) phases[i] = rand() * 20;
    geo.setAttribute("aPhase", new THREE.InstancedBufferAttribute(phases, 1));
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, color: tint, metalness: 0.75, roughness: 0.28, side: THREE.DoubleSide });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.uniforms.uTime;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float aPhase;\nuniform float uTime;\nvarying vec2 vFish;\nvarying float vBlink;")
        .replace(
          "#include <begin_vertex>",
          // Ikan mengibas ke samping (beda dengan mamalia laut), makin kuat ke ekor
          "#include <begin_vertex>\nfloat tailK = clamp((0.06 - position.z) / 0.2, 0.0, 1.0);\ntransformed.x += sin(uTime * 9.0 + aPhase - position.z * 22.0) * 0.022 * tailK * tailK;\nvFish = position.yz;\nvBlink = pow(0.5 + 0.5 * sin(uTime * (0.7 + 0.04 * aPhase) + aPhase * 7.0), 5.0);",
        );
      if (!lights) return;
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vFish;\nvarying float vBlink;")
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.12, 0.5, 1.0) * (0.08 + 1.1 * vBlink) * smoothstep(-0.006, -0.03, vFish.x) * (0.55 + 0.45 * sin(vFish.y * 190.0));",
        );
    };
    mat.customProgramCacheKey = () => `fish-v2-${lights}`;
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.frustumCulled = false;
    for (let i = 0; i < count; i++) {
      this.params.push({
        r: this.radius * (0.45 + rand() * 0.75),
        h: (rand() - 0.5) * 2.2,
        phase: rand() * Math.PI * 2,
        speed: 0.38 + rand() * 0.14,
        wob: rand() * 10,
      });
      this.prev.push(new THREE.Vector3());
    }
  }

  update(t: number) {
    this.uniforms.uTime.value = t;
    const d = this.dummy;
    const tmp = new THREE.Vector3();
    this.params.forEach((p, i) => {
      const a = t * p.speed + p.phase;
      const r = p.r + Math.sin(t * 0.7 + p.wob) * 0.35;
      tmp.set(
        this.center.x + Math.cos(a) * r,
        this.center.y + p.h + Math.sin(a * 1.7 + p.wob) * 0.45,
        this.center.z + Math.sin(a) * r * 0.75,
      );
      // Arah hadap = arah gerak (turunan posisi), dihitung dari posisi sedikit ke depan
      const a2 = a + 0.05;
      const ahead = new THREE.Vector3(
        this.center.x + Math.cos(a2) * r,
        this.center.y + p.h + Math.sin(a2 * 1.7 + p.wob) * 0.45,
        this.center.z + Math.sin(a2) * r * 0.75,
      );
      d.position.copy(tmp);
      d.lookAt(ahead);
      d.updateMatrix();
      this.mesh.setMatrixAt(i, d.matrix);
      this.prev[i].copy(tmp);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ salju laut & gelembung

const SNOW_VERT = /* glsl */ `
attribute float aSeed;
uniform float uTime;
uniform vec3 uCam;
uniform float uScale;
uniform float uBox;
uniform float uLamp;
varying float vSeed;
varying float vAlpha;
varying float vLit;
void main() {
  vec3 drift = vec3(sin(uTime * 0.1 + aSeed * 20.0) * 0.4, -uTime * 0.12, cos(uTime * 0.08 + aSeed * 11.0) * 0.4);
  // Partikel "membungkus" kamera: posisi dimodulo kotak di sekitar kamera supaya selalu ada di mana pun kamera berada
  vec3 p = mod(position + drift - uCam + uBox * 0.5, uBox) - uBox * 0.5 + uCam;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float d = -mv.z;
  gl_PointSize = uScale * (0.6 + aSeed * 1.4) / max(d, 0.5);
  vAlpha = smoothstep(0.4, 1.5, d) * exp(-d * 0.07);
  vSeed = aSeed;
  // Di laut dalam serpihannya berkilau saat terkena lampu selam, paling terang di dekat kamera & di tengah sorot
  vLit = uLamp * exp(-dot(mv.xy, mv.xy) / (d * d * 0.22)) * smoothstep(17.0, 3.0, d);
  gl_Position = projectionMatrix * mv;
}
`;

const SNOW_FRAG = /* glsl */ `
uniform float uTime;
uniform float uAmount;
uniform float uGlow;
varying float vSeed;
varying float vAlpha;
varying float vLit;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  float soft = smoothstep(0.5, 0.0, r);
  // ~12% partikel adalah plankton bercahaya yang berkedip pelan (lebih terlihat di laut dalam/malam)
  float bio = step(0.88, vSeed) * (0.5 + 0.5 * sin(uTime * (0.8 + vSeed * 2.0) + vSeed * 50.0));
  vec3 col = vec3(0.55, 0.65, 0.7) * (0.05 + 0.3 * vLit) + vec3(0.3, 0.8, 1.0) * bio * uGlow;
  gl_FragColor = vec4(col * soft * vAlpha * uAmount, 1.0);
}
`;

export class MarineSnow {
  points: THREE.Points;
  material: THREE.ShaderMaterial;
  constructor(count: number, box = 34) {
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos.set([(rand() - 0.5) * box, (rand() - 0.5) * box, (rand() - 0.5) * box], i * 3);
      seed[i] = rand();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    this.material = new THREE.ShaderMaterial({
      vertexShader: SNOW_VERT,
      fragmentShader: SNOW_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uCam: { value: new THREE.Vector3() },
        uScale: { value: 30 },
        uBox: { value: box },
        uAmount: { value: 0 },
        uGlow: { value: 0 },
        uLamp: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(g, this.material);
    this.points.frustumCulled = false;
  }
}

const BUBBLE_VERT = /* glsl */ `
attribute float aSeed;
uniform float uTime;
uniform vec3 uCam;
uniform float uScale;
varying float vAlpha;
void main() {
  float life = fract(uTime * (0.25 + aSeed * 0.25) + aSeed * 7.0);
  vec3 p = uCam + position + vec3(sin(uTime * 3.0 + aSeed * 40.0) * 0.06, life * 6.0 - 3.0, 0.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = uScale * (0.4 + aSeed) / max(-mv.z, 0.3);
  vAlpha = sin(life * 3.14159) * step(p.y, -0.05);
  gl_Position = projectionMatrix * mv;
}
`;

const BUBBLE_FRAG = /* glsl */ `
uniform float uAmount;
varying float vAlpha;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  // Gelembung: tepi terang, tengah bening, titik kilau di kiri atas
  float rim = smoothstep(0.6, 0.95, r) * smoothstep(1.0, 0.92, r);
  float spec = smoothstep(0.25, 0.0, length(gl_PointCoord - vec2(0.35, 0.32)));
  gl_FragColor = vec4(vec3(0.7, 0.88, 1.0) * (rim * 0.5 + spec * 0.8) * vAlpha * uAmount, 1.0);
}
`;

export class Bubbles {
  points: THREE.Points;
  material: THREE.ShaderMaterial;
  constructor(count: number) {
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos.set([(rand() - 0.5) * 5, 0, -1.5 - rand() * 5], i * 3);
      seed[i] = rand();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    this.material = new THREE.ShaderMaterial({
      vertexShader: BUBBLE_VERT,
      fragmentShader: BUBBLE_FRAG,
      uniforms: { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uScale: { value: 26 }, uAmount: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(g, this.material);
    this.points.frustumCulled = false;
  }
}

// ------------------------------------------------------------------ cipratan (hero)

const SPLASH_VERT = /* glsl */ `
attribute vec3 aVel;
attribute vec2 aSeed; // acak; 1 = kabut air
uniform float uAge, uScale, uForce, uBlow;
uniform vec3 uOrigin, uPush;
varying float vAlpha;
varying vec3 vStreak;
varying float vMist;
void main() {
  float mist = aSeed.y;
  float t = uAge - aSeed.x * 0.2; // menyembur bertahap, tidak meletus sekaligus
  // Tetes jatuh melengkung dan terbawa arah badannya; kabut mengambang lalu bubar
  vec3 v = aVel * sqrt(uForce) + uPush;
  if (uBlow > 0.5) v = vec3(aVel.x * 0.4, 0.8 + aSeed.x * 2.2, aVel.z * 0.4) + uPush;
  float drag = mix(0.5, 2.8, mist);
  float fall = mix(1.0, 0.1, mist);
  float gone = exp(-drag * max(t, 0.0));
  vec3 p = uOrigin + position + v * (1.0 - gone) / drag + vec3(0.0, -4.9 * t * t * fall, 0.0);
  vec3 speed = v * gone + vec3(0.0, -9.8 * t * fall, 0.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec4 ahead = modelViewMatrix * vec4(p + speed * 0.02, 1.0);
  vec2 way = ahead.xy / ahead.z - mv.xy / mv.z;
  float stretch = mix(1.0 + min(length(speed) * 0.35, 2.2), 1.0, mist);
  vStreak = vec3(length(way) > 1e-6 ? normalize(-way) : vec2(0.0, 1.0), stretch);
  vMist = mist;
  float size = mix(0.35 + aSeed.x * aSeed.x * 1.1, (6.0 + aSeed.x * 7.0) * (0.5 + t * 1.6), mist);
  gl_PointSize = uScale * size * stretch / max(-mv.z, 0.5);
  float drop = (1.0 - uBlow) * (1.0 - smoothstep(0.7, 1.5, t)) * 0.85;
  float fog = (1.0 - smoothstep(0.1, 1.0, t)) * mix(0.16 * uForce, 0.1, uBlow);
  vAlpha = mix(drop, fog, mist) * step(-0.02, p.y) * step(0.0, t);
  gl_Position = projectionMatrix * mv;
}
`;

const SPLASH_FRAG = /* glsl */ `
uniform vec3 uColor;
varying float vAlpha;
varying vec3 vStreak;
varying float vMist;
void main() {
  // Tetes memanjang searah geraknya
  vec2 q = vec2(gl_PointCoord.x - 0.5, 0.5 - gl_PointCoord.y);
  float r = length(vec2(dot(q, vStreak.xy), dot(q, vec2(-vStreak.y, vStreak.x)) * vStreak.z));
  float a = mix(smoothstep(0.5, 0.15, r), pow(smoothstep(0.5, 0.0, r), 1.6), vMist);
  gl_FragColor = vec4(uColor, a * vAlpha);
}
`;

const RIPPLE_FRAG = /* glsl */ `
uniform float uAge;
uniform float uForce;
uniform vec3 uColor;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float bump = noise(p * 5.0 + uAge * 0.3);
  float r = length(p) + (bump - 0.5) * 0.09;
  float ring = 0.0;
  // Riak yang melebar, terputus-putus oleh permukaan air yang tidak rata
  for (int i = 0; i < 3; i++) {
    float age = uAge - float(i) * 0.4;
    if (age < 0.0) continue;
    float away = (r - age * 0.4) * (17.0 - age * 3.0);
    ring += exp(-away * away) * (1.0 - smoothstep(0.3, 2.2, age)) * smoothstep(0.25, 0.75, noise(p * 9.0 + float(i) * 7.0));
  }
  // Buih putih di titik tembus, pecah lalu larut
  float foam = noise(p * 11.0 + 3.0) * 0.6 + noise(p * 27.0) * 0.4;
  foam = smoothstep(0.5, 0.8, foam + 0.42 - length(p) / (0.16 + uAge * 0.13)) * (1.0 - smoothstep(0.5, 2.8, uAge));
  float a = (ring * (0.12 + 0.2 * uForce) + foam * 0.75 * uForce) * smoothstep(1.0, 0.7, length(p));
  gl_FragColor = vec4(uColor, a);
}
`;

/** Air yang tersibak saat lumba-lumba menembus permukaan: tetes, kabut, buih, dan riak */
export class Splash {
  group = new THREE.Group();
  private ripple: THREE.Mesh;
  private dropMat: THREE.ShaderMaterial;
  private rippleMat: THREE.ShaderMaterial;
  private born = -100;

  constructor(count = 240) {
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const seed = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const out = 0.25 + rand() * rand() * 2.1;
      pos.set([Math.cos(a) * 0.2 * rand(), 0, Math.sin(a) * 0.2 * rand()], i * 3);
      vel.set([Math.cos(a) * out, 1.2 + rand() * 4.4 * (1 - out * 0.22), Math.sin(a) * out], i * 3);
      seed.set([rand(), i % 9 === 0 ? 1 : 0], i * 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aVel", new THREE.BufferAttribute(vel, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 2));
    const look = { transparent: true, depthWrite: false };
    this.dropMat = new THREE.ShaderMaterial({
      ...look,
      vertexShader: SPLASH_VERT,
      fragmentShader: SPLASH_FRAG,
      uniforms: {
        uAge: { value: -1 },
        uOrigin: { value: new THREE.Vector3() },
        uPush: { value: new THREE.Vector3() },
        uScale: { value: 40 },
        uForce: { value: 1 },
        uBlow: { value: 0 },
        uColor: { value: new THREE.Color() },
      },
    });
    const drops = new THREE.Points(g, this.dropMat);
    drops.frustumCulled = false;

    this.rippleMat = new THREE.ShaderMaterial({
      ...look,
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: RIPPLE_FRAG,
      uniforms: { uAge: { value: -1 }, uForce: { value: 1 }, uColor: { value: new THREE.Color() } },
    });
    this.ripple = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), this.rippleMat);
    this.ripple.rotation.x = -Math.PI / 2;
    this.group.add(drops, this.ripple);
  }

  /** `at.y` diabaikan kecuali untuk embusan napas. `force` 0..1; `push` = arah gerak badan (m/s) yang ikut menyeret air */
  trigger(at: THREE.Vector3, t: number, force: number, push?: THREE.Vector3, blow = false) {
    this.born = t;
    const u = this.dropMat.uniforms;
    (u.uOrigin.value as THREE.Vector3).set(at.x, blow ? at.y : 0, at.z);
    if (push) (u.uPush.value as THREE.Vector3).copy(push);
    else (u.uPush.value as THREE.Vector3).set(0, 0, 0);
    u.uForce.value = this.rippleMat.uniforms.uForce.value = force;
    u.uBlow.value = blow ? 1 : 0;
    this.ripple.visible = !blow;
    this.ripple.position.set(at.x, 0.03, at.z);
  }

  update(t: number, color: THREE.Color, visible: boolean) {
    const age = t - this.born;
    this.group.visible = visible && age < 3.2;
    if (!this.group.visible) return;
    for (const { uniforms: u } of [this.dropMat, this.rippleMat]) {
      u.uAge.value = age;
      (u.uColor.value as THREE.Color).copy(color);
    }
  }
}
