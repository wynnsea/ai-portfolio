/*
 * Adegan laut three.js untuk semua halaman publik. Dimuat lewat import() dinamis oleh ocean-world.tsx supaya three.js
 * tidak memperlambat tampilan pertama.
 *
 * Alur kamera (lihat dive.ts): di hero homepage kamera di atas air menghadap bulan; saat digulir, kamera menembus
 * permukaan lalu turun melewati zona cahaya → senja → tengah malam → dasar laut di footer. Halaman lain mulai langsung di
 * dalam air; saat pindah halaman kamera berenang ke kedalaman halaman baru (travelTo).
 *
 * Penghuni per kedalaman (y dunia, 1 = 1 m adegan):
 *   permukaan   lumba-lumba pemandu: berenang dengan sirip punggung membelah air, lalu melompat (hero)
 *   0..−35      lumba-lumba pemandu ikut menyelam + dua kawanan lumba-lumba melintas, bola ikan sarden
 *   −30..−75    ikan zona senja, paus melintas jauh di kabut
 *   −62..−152   kawanan ubur-ubur bercahaya (jelly-bloom.ts), plankton berkilau
 *   −163        dasar laut, batu, karang lunak bercahaya, lentera batu (tōrō), lampu selam menyala
 */

import * as THREE from "three";
import { OCEAN_FRAGMENT, OCEAN_VERTEX } from "@/components/ocean/ocean-shader";
import { DOLPHIN, WHALE, buildCetacean, cetaceanMaterial, type SwimUniforms } from "@/components/ocean/cetacean";
import { JellyBloom } from "@/components/ocean/jelly-bloom";
import { Bubbles, FishSchool, MarineSnow, Seabed, Splash } from "@/components/ocean/life";
import { SEABED_Y, diveState, mixDive, underBase, type DiveState } from "@/components/ocean/dive";

// Tone mapping sama dengan versi shader lama (1 − e^(−x)), lebih lembut di gelap daripada ACES
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  "vec3 CustomToneMapping( vec3 color ) { return color; }",
  "vec3 CustomToneMapping( vec3 color ) { return 1.0 - exp( -color * toneMappingExposure ); }",
);

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const FOV = 35.76;
/** Sudut tengadah kamera di hero (sebelum digulir) */
const HERO_PITCH = 0.075;
/**
 * Layar tegak (HP, tablet berdiri): teks hero menutupi paruh bawah layar, jadi kamera menunduk sedikit. Cakrawala naik
 * ke atas judul dan semua teks berada di atas air yang gelap, bukan di langit siang yang terang.
 */
const HERO_PITCH_TALL = -0.06;
const isTall = (w: number, h: number) => w / h < 0.8;
const heroPitch = (w: number, h: number) => (isTall(w, h) ? HERO_PITCH_TALL : HERO_PITCH);

/** Lama kamera berenang ke halaman baru (detik) */
const TRAVEL = 1.7;

/** Seberapa dalam (NDC) lintasan turun di tengah jalan saat bulan menyeberang jadi matahari */
const ORB_DIP = 0.22;

/**
 * Arah bulan (day = 0) sampai matahari (day = 1), dihitung dari posisi layar yang diinginkan pada kamera hero supaya
 * selalu terlihat di layar apa pun (dia sekaligus tombol ganti tema). Layar lebar: bulan kiri atas, matahari kanan atas,
 * 320px dari tepi kanan kolom isi (max-w-7xl) supaya jejak kilaunya tidak jatuh di belakang teks kanan bawah.
 * Layar tegak (HP): kebalikannya. Saat berganti ia menyeberang lewat lengkungan yang turun supaya tidak lewat di belakang
 * navbar. Di layar pendek posisinya diturunkan supaya tidak tertutup navbar.
 */
function orbDirection(w: number, h: number, day: number, out = new THREE.Vector3()) {
  const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const tall = isTall(w, h);
  const moon = tall ? 0.45 : -0.55;
  const sun = tall ? -0.45 : ((Math.min(w, (w + 1280) / 2) - 320) / w) * 2 - 1;
  const x = lerp(moon, sun, day) * tan * (w / h);
  const y = (Math.min(tall ? 0.62 : 0.66, 1 - 220 / h) - ORB_DIP * Math.sin(Math.PI * day)) * tan;
  const c = Math.cos(heroPitch(w, h));
  const s = Math.sin(heroPitch(w, h));
  return out.set(x, y * c + s, y * s - c).normalize();
}

/** Satu mamalia laut yang berenang: mesh + uniform renang + orientasi yang dihaluskan */
class Swimmer {
  mesh: THREE.Mesh;
  u: SwimUniforms;
  private prev = new THREE.Vector3();
  private has = false;
  private look = new THREE.Object3D();
  speed = 0;

  constructor(geo: THREE.BufferGeometry, scale = 1) {
    const { material, uniforms } = cetaceanMaterial();
    this.mesh = new THREE.Mesh(geo, material);
    this.mesh.scale.setScalar(scale);
    this.mesh.frustumCulled = false;
    this.u = uniforms;
  }

  /** Pindah ke posisi baru; arah hadap mengikuti arah gerak (dihaluskan) */
  moveTo(p: THREE.Vector3, dt: number, turnRate = 6) {
    if (!this.has) {
      this.prev.copy(p);
      this.mesh.position.copy(p);
      this.has = true;
      return;
    }
    const v = p.clone().sub(this.prev);
    const dist = v.length();
    this.speed = dt > 0 ? dist / dt : 0;
    if (dist > 1e-4) {
      this.look.position.copy(p);
      this.look.lookAt(p.clone().add(v));
      this.mesh.quaternion.slerp(this.look.quaternion, clamp(dt * turnRate));
    }
    this.mesh.position.copy(p);
    this.prev.copy(p);
  }

  swim(dt: number, t: number, amp: number, base = 2.0) {
    this.u.uPhase.value += dt * (base + this.speed * 2.2);
    this.u.uAmp.value += (amp - this.u.uAmp.value) * clamp(dt * 4);
    this.u.uTime.value = t;
  }
}

function gradientEnv(pmrem: THREE.PMREMGenerator, top: number[], mid: number[], bottom: number[], ld: THREE.Vector3, lc: number[]) {
  const scene = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uTop: { value: new THREE.Vector3(...top) },
      uMid: { value: new THREE.Vector3(...mid) },
      uBottom: { value: new THREE.Vector3(...bottom) },
      uLd: { value: ld.clone() },
      uLc: { value: new THREE.Vector3(...lc) },
    },
    vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 uTop, uMid, uBottom, uLd, uLc; varying vec3 vDir;
      void main(){ vec3 d = normalize(vDir); float y = d.y;
        vec3 c = y > 0.0 ? mix(uMid, uTop, pow(y, 0.5)) : mix(uMid, uBottom, pow(-y, 0.4));
        c += uLc * (pow(max(dot(d, uLd), 0.0), 48.0) * 5.0 + pow(max(dot(d, uLd), 0.0), 4.0) * 0.3);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), mat));
  const rt = pmrem.fromScene(scene, 0.02);
  mat.dispose();
  return rt;
}

export type OceanSceneOptions = {
  mobile: boolean;
  anchor?: () => DOMRect | null;
  /** Posisi bulan/matahari di layar (px) tiap frame, untuk menempatkan tombol ganti tema di atasnya */
  onOrb?: (x: number, y: number, visible: boolean) => void;
};

export class OceanScene {
  readonly renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400);
  private orbDir = orbDirection(window.innerWidth, window.innerHeight, 0);
  private size = { w: window.innerWidth, h: window.innerHeight };
  private bgUniforms = {
    uTime: { value: 0 },
    uDay: { value: 0 },
    uDusk: { value: 1 },
    uTall: { value: 0 },
    uCamPos: { value: new THREE.Vector3() },
    uCamWorld: { value: new THREE.Matrix4() },
    uInvProj: { value: new THREE.Matrix4() },
    uLightDir: { value: new THREE.Vector3(0, 1, 0) },
  };
  private sun = new THREE.DirectionalLight(0xffffff, 1);
  private hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 0.5);
  private lamp = new THREE.SpotLight(0xd8ecff, 0, 45, 0.6, 0.85, 1.1);
  private fog = new THREE.FogExp2(0x000000, 0.01);
  private envs: THREE.WebGLRenderTarget[] = [];
  private pmrem: THREE.PMREMGenerator;

  private guide: Swimmer;
  private pod: Swimmer[];
  private whale: Swimmer;
  private clip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.02);
  private splashes: Splash[] = [new Splash(), new Splash()];
  private splashIdx = 0;
  private lastGuideY = -1;
  private sardines: FishSchool;
  private twilightFish: FishSchool;
  private bloom: JellyBloom;
  private snow: MarineSnow;
  private bubbles: Bubbles;
  private seabed: Seabed;

  private anchor = new THREE.Vector3(6, 0, -18);
  private state: DiveState;
  private smoothScroll = -1;
  /** Asal & progres (0..1) perjalanan kamera saat pindah halaman; 1 = sudah sampai */
  private from: DiveState;
  private travel = 1;
  private now = 0;
  private whaleAt = 0;
  private maxScroll = 1;
  private lastCamY = 1.9;
  private burstAt = -100;
  day = 0;
  dayTarget = 0;
  pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  quality: number;

  constructor(
    canvas: HTMLCanvasElement,
    private opts: OceanSceneOptions,
    /** Kedalaman awal halaman (y); null = homepage (lihat diveStart) */
    private start: number | null = null,
  ) {
    this.state = this.from = diveState(0, 1, 1, start);
    this.lastCamY = this.state.camY;
    if (start !== null) this.burstAt = 0; // baru tercebur: sisa gelembung naik saat halaman dibuka
    this.callWhale();
    this.quality = opts.mobile ? 0.55 : 0.75;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !opts.mobile, alpha: false, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.CustomToneMapping;
    this.renderer.localClippingEnabled = true;
    this.pmrem = new THREE.PMREMGenerator(this.renderer);

    this.camera.rotation.order = "YXZ";
    this.scene.add(this.camera);
    this.scene.fog = this.fog;

    // Latar (langit/laut tak terhingga) digambar pertama tanpa depth
    const tri = new THREE.BufferGeometry();
    tri.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const bg = new THREE.Mesh(
      tri,
      new THREE.ShaderMaterial({ vertexShader: OCEAN_VERTEX, fragmentShader: OCEAN_FRAGMENT, uniforms: this.bgUniforms, depthTest: false, depthWrite: false }),
    );
    bg.frustumCulled = false;
    bg.renderOrder = -1000;
    this.scene.add(bg);

    // Cahaya: bulan/matahari, langit, dan lampu selam (menyala di laut dalam, menempel di kamera)
    this.scene.add(this.sun, this.sun.target, this.hemi);
    this.camera.add(this.lamp, this.lamp.target);
    this.lamp.position.set(0.5, 0.4, 0);
    this.lamp.target.position.set(0, -3, -10);

    // Environment map (pantulan kulit basah): atas/bawah air × malam/siang
    const ub = (d: number, day: number, up: number, k = 1) => underBase(d, day, up).map((v) => v * k);
    const moonDir = orbDirection(window.innerWidth, window.innerHeight, 0);
    const sunDir = orbDirection(window.innerWidth, window.innerHeight, 1);
    this.envs = [
      gradientEnv(this.pmrem, [0.002, 0.005, 0.012], [0.022, 0.05, 0.09], [0.004, 0.014, 0.026], moonDir, [0.7, 0.78, 0.9]),
      gradientEnv(this.pmrem, [0.035, 0.16, 0.42], [0.38, 0.6, 0.78], [0.008, 0.05, 0.1], sunDir, [1.5, 1.42, 1.3]),
      gradientEnv(this.pmrem, ub(4, 0, 0.9, 3), ub(4, 0, 0), ub(4, 0, -0.9), moonDir, [0.1, 0.25, 0.4]),
      gradientEnv(this.pmrem, ub(4, 1, 0.9, 3), ub(4, 1, 0), ub(4, 1, -0.9), sunDir, [0.4, 0.9, 1.4]),
    ];

    // Lumba-lumba
    const dolphinGeo = buildCetacean(DOLPHIN, opts.mobile ? "low" : "high");
    this.guide = new Swimmer(dolphinGeo);
    (this.guide.mesh.material as THREE.MeshPhysicalMaterial).clippingPlanes = [this.clip];
    this.scene.add(this.guide.mesh);
    const podGeo = opts.mobile ? dolphinGeo : buildCetacean(DOLPHIN, "low");
    this.pod = [new Swimmer(podGeo, 0.95), new Swimmer(podGeo, 0.85)];
    this.pod.forEach((p) => this.scene.add(p.mesh));
    this.whale = new Swimmer(buildCetacean(WHALE, "low"), 6.5);
    this.scene.add(this.whale.mesh);
    this.splashes.forEach((s) => this.scene.add(s.group));

    // Ikan, ubur-ubur, partikel, dasar laut
    this.sardines = new FishSchool(opts.mobile ? 70 : 170, 0xffffff, 3.2);
    this.twilightFish = new FishSchool(opts.mobile ? 40 : 90, 0x6f8fb0, 2.6);
    this.bloom = new JellyBloom(opts.mobile ? 9 : 16, -62, -152, opts.mobile);
    this.snow = new MarineSnow(opts.mobile ? 700 : 1600);
    this.bubbles = new Bubbles(opts.mobile ? 60 : 120);
    this.seabed = new Seabed(-6);
    this.scene.add(
      this.sardines.mesh,
      this.twilightFish.mesh,
      this.bloom.group,
      this.snow.points,
      this.bubbles.points,
      this.seabed.group,
    );
    // Shader ubur-ubur disiapkan dari awal supaya scroll tidak tersendat saat yang pertama masuk layar
    this.renderer.compile(this.bloom.group, this.camera, this.scene);
  }

  /** Ukuran kanvas, batas scroll, dan titik lompat lumba-lumba (diambil dari elemen penanda di hero) */
  resize() {
    const canvas = this.renderer.domElement;
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5) * this.quality);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.size = { w, h };
    this.bgUniforms.uTall.value = isTall(w, h) ? 1 : 0;
    orbDirection(w, h, this.day, this.orbDir);
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    this.bloom.resize(tan * (w / h), (2 * tan) / this.renderer.domElement.height, -6);
    this.measure();
  }

  /** Batas scroll & titik lompat lumba-lumba. Dipanggil juga saat konten selesai dimuat (tinggi halaman berubah) */
  measure() {
    this.maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    // Jarak lompat tetap (supaya ukuran & tingginya pas di layar apa pun); posisi kiri-kanan mengikuti penanda DOM
    const rect = this.opts.anchor?.();
    const dist = isTall(this.size.w, this.size.h) ? 22 : 14.5;
    const halfW = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.aspect * dist;
    const ndcX = rect ? ((rect.left + rect.width / 2) / window.innerWidth) * 2 - 1 : 0.6;
    this.anchor.set(THREE.MathUtils.clamp(ndcX, -0.7, 0.7) * halfW, 0, -dist);
  }

  /** Pindah halaman: kamera berenang dari posisi sekarang ke kedalaman halaman baru, diiringi gelembung */
  travelTo(start: number | null) {
    this.start = start;
    this.from = this.state;
    this.travel = 0;
    this.smoothScroll = -1;
    this.burstAt = this.now;
    this.callWhale();
  }

  /** Langsung ke keadaan akhir tanpa gerak (reduced motion) */
  settle() {
    this.day = this.dayTarget;
    this.travel = 1;
    this.smoothScroll = -1;
  }

  /** Di halaman yang mulai di zona paus: paus sudah hampir masuk layar saat pengunjung tiba, bukan menunggu ±30 detik */
  private callWhale() {
    if (this.start !== null && this.start < -40 && this.start > -100 && !this.whale?.mesh.visible) this.whaleAt = this.now - 27;
  }

  /** Lintasan lumba-lumba di hero: berenang dengan sirip muncul di air → melompat → menyelam, bolak-balik */
  private heroPath(t: number, out: THREE.Vector3) {
    const P = 8.5;
    const cycle = Math.floor(t / P);
    const u = t - cycle * P;
    const dir = cycle % 2 === 0 ? 1 : -1;
    const A = this.anchor;
    const leapAt = 4.6;
    const leapDur = 1.25;
    let x: number;
    let y: number;
    let air = false;
    if (u < leapAt) {
      const k = u / leapAt;
      x = A.x - dir * (5.2 - 3.6 * k);
      // Naik dari dalam ke dekat permukaan (sirip punggung terlihat), sempat muncul bernapas, menukik sebelum melompat
      y = -1.5 + 1.2 * sstep(0, 0.6, k) + 0.2 * Math.exp(-(((k - 0.45) / 0.07) ** 2)) - 0.25 * sstep(0.82, 1, k);
    } else if (u < leapAt + leapDur) {
      const k = (u - leapAt) / leapDur;
      x = A.x - dir * 1.6 + dir * 3.2 * k;
      y = -0.5 + 4 * 2.1 * k * (1 - k);
      air = true;
    } else {
      const k = (u - leapAt - leapDur) / (P - leapAt - leapDur);
      x = A.x + dir * (1.6 + 2.6 * k);
      y = -0.5 - 1.2 * Math.sin(Math.min(1, k * 1.6) * (Math.PI / 2));
    }
    out.set(x, y, A.z - 0.6 + Math.sin(t * 0.3) * 0.3);
    return air;
  }

  frame(dt: number, t: number) {
    const vh = window.innerHeight;
    const target = window.scrollY;
    this.smoothScroll = this.smoothScroll < 0 ? target : this.smoothScroll + (target - this.smoothScroll) * clamp(dt * 8);
    const goal = diveState(this.smoothScroll, vh, this.maxScroll, this.start);
    this.travel = Math.min(1, this.travel + dt / TRAVEL);
    this.now = t;
    const st = (this.state = this.travel < 1 ? mixDive(this.from, goal, sstep(0, 1, this.travel)) : goal);
    this.day += (this.dayTarget - this.day) * clamp(dt * 2.2);
    const p = this.pointer;
    p.x += (p.tx - p.x) * clamp(dt * 1.5);
    p.y += (p.ty - p.y) * clamp(dt * 1.5);
    const day = this.day;

    // ---------------- kamera
    const cam = this.camera;
    const under = sstep(0.25, -0.25, st.camY);
    const bob = Math.sin(t * 0.35) * 0.04 * (1 - under) + Math.sin(t * 0.21) * 0.08 * under;
    cam.position.set(p.x * lerp(0.35, 0.6, under), st.camY + bob, -st.hero * 6);
    let pitch: number;
    if (st.hero <= 0.4) pitch = lerp(heroPitch(this.size.w, this.size.h), 0, st.hero / 0.4);
    else if (st.hero < 1) {
      const s = (st.hero - 0.4) / 0.6;
      pitch = -0.05 * s - 0.24 * Math.sin(Math.PI * s);
    } else pitch = -0.05 - 0.27 * sstep(0, 1, st.near);
    cam.rotation.set(pitch + p.y * 0.012, -p.x * 0.02, 0);
    cam.updateMatrixWorld();

    // Gelembung saat menembus permukaan ke bawah
    if (this.lastCamY > 0 && st.camY <= 0) this.burstAt = t;
    this.lastCamY = st.camY;

    // ---------------- cahaya & kabut
    const ld = orbDirection(this.size.w, this.size.h, day, this.orbDir);
    // Tombol ganti tema mengikuti bulan/matahari, hanya selama hero masih terlihat
    if (this.opts.onOrb) {
      const s = cam.position.clone().addScaledVector(ld, 10).project(cam);
      const on = st.hero < 0.25 && s.z < 1 && Math.abs(s.x) < 0.98 && Math.abs(s.y) < 0.98;
      this.opts.onOrb(((s.x + 1) / 2) * this.size.w, ((1 - s.y) / 2) * this.size.h, on);
    }
    const depthU = Math.max(0, -st.camY);
    const atten = Math.exp(-depthU * 0.055);
    const lightCol = new THREE.Color(lerp(0.78, 1.0, day), lerp(0.86, 0.95, day), lerp(1.0, 0.86, day));
    const waterTint = new THREE.Color(0.35, 0.75, 1.0);
    this.sun.color.copy(lightCol).lerp(lightCol.clone().multiply(waterTint), under);
    this.sun.intensity = lerp(0.9, 2.6, day) * lerp(1, atten * 1.3, under);
    this.sun.position.copy(cam.position).addScaledVector(ld, 50);
    this.sun.target.position.copy(cam.position);
    this.sun.target.updateMatrixWorld();

    const above = new THREE.Color(lerp(0.05, 0.45, day), lerp(0.08, 0.6, day), lerp(0.14, 0.8, day));
    const upCol = new THREE.Color(...underBase(depthU, day, 0.9).map((v) => v * 6));
    this.hemi.color.copy(above).lerp(upCol, under);
    this.hemi.groundColor.setRGB(0.004, 0.01, 0.02);
    this.hemi.intensity = lerp(lerp(0.6, 1.3, day), 0.9 * atten + 0.05, under);
    // Lampu selam: menyala di laut dalam, atau saat mendekati dasar laut yang tidak lagi terjangkau cahaya permukaan.
    // Sorotnya mengikuti kursor, seperti senter yang diarahkan pengunjung.
    this.lamp.intensity = Math.max(sstep(-105, -150, st.camY), sstep(0.1, 0.8, st.near) * sstep(-20, -70, st.camY)) * 18;
    this.lamp.target.position.set(p.x * 3.4, -3 + p.y * 2.2, -10);

    // Sama dengan nightHorizon & dayHorizon di ocean-shader.ts
    const horizon = new THREE.Color(lerp(0.022, 0.13, day), lerp(0.05, 0.31, day), lerp(0.09, 0.51, day));
    const water = new THREE.Color(...underBase(depthU, day, 0));
    this.fog.color.copy(horizon).lerp(water, under);
    // Air dalam justru lebih jernih (sedikit plankton): kabut menipis dengan kedalaman
    this.fog.density = lerp(0.004, lerp(0.05, 0.036, day) * lerp(1, 0.55, sstep(0, 0.5, st.depth)) * lerp(1, 1.9, sstep(0.28, 1, st.near)), under);

    const envIdx = (under > 0.5 ? 2 : 0) + (day > 0.5 ? 1 : 0);
    this.scene.environment = this.envs[envIdx].texture;
    this.scene.environmentIntensity = under > 0.5 ? 0.15 + atten : 1;

    // Teks section butuh latar lebih gelap setelah hero: eksposur diturunkan (berlaku untuk seluruh adegan)
    const scrim = sstep(0.35, 1, st.hero);
    this.renderer.toneMappingExposure = lerp(1.1, 1.25, day) * lerp(1, lerp(0.9, 0.72, day), scrim);

    // ---------------- latar
    const u = this.bgUniforms;
    u.uTime.value = t;
    u.uDay.value = day;
    u.uDusk.value = 1 - sstep(0, 0.4, st.hero);
    u.uCamPos.value.copy(cam.position);
    u.uCamWorld.value.copy(cam.matrixWorld);
    u.uInvProj.value.copy(cam.projectionMatrixInverse);
    u.uLightDir.value.copy(ld);

    // ---------------- lumba-lumba pemandu
    const heroPos = new THREE.Vector3();
    const air = this.heroPath(t, heroPos);
    const base = new THREE.Vector3(0, st.camY, cam.position.z);
    const escort = new THREE.Vector3(
      2.4 + Math.sin(t * 0.23) * 1.3,
      -0.8 + Math.sin(t * 0.37) * 0.45,
      -8.5 + Math.cos(t * 0.23) * 1.8,
    ).add(base);
    // Lumba-lumba tidak menyelam sedalam kamera: di bawah ±50 m adegan ia tertinggal & hilang di kabut atas
    escort.y = Math.max(escort.y, -46);
    const w = sstep(0.45, 0.92, st.hero);
    const gPos = heroPos.lerp(escort, w);
    this.guide.moveTo(gPos, dt, air ? 9 : 5);
    this.guide.swim(dt, t, air && w < 0.5 ? 0.25 : 1);
    this.guide.u.uCaustic.value = under * Math.exp(-Math.max(0, -gPos.y) * 0.07) * lerp(0.35, 1.2, day);
    this.guide.u.uRim.value = lerp(1.1, 0.25, day) * (1 - under * 0.6);
    // Dipotong di garis air hanya saat kamera di atas air (dari bawah, badan di dalam air harus terlihat)
    this.clip.constant = under < 0.5 ? 0.02 : 1000;
    // Cipratan saat badan melewati garis air ketika kamera di atas
    if (w < 0.5 && under < 0.5 && Math.sign(gPos.y) !== Math.sign(this.lastGuideY) && (air || this.lastGuideY > 0)) {
      this.splashes[this.splashIdx].trigger(gPos.x, gPos.z, t);
      this.splashIdx = (this.splashIdx + 1) % this.splashes.length;
    }
    this.lastGuideY = gPos.y;
    this.splashes.forEach((s) => s.update(t, lerp(0.55, 1.1, day) * (1 - under)));

    // ---------------- kawanan lumba-lumba (zona cahaya)
    const podVisible = st.camY < -2 && st.camY > -38;
    this.pod.forEach((d, i) => {
      d.mesh.visible = podVisible;
      if (!podVisible) return;
      const uu = (t + i * 1.3) % 16;
      const pos = new THREE.Vector3(-17 + uu * 2.1, st.camY - 1.6 + i * 1.1 + Math.sin(uu * 0.8 + i) * 0.35, cam.position.z - 13 - i * 2.6);
      if (uu < 0.05) d.moveTo(pos, 0); // mulai lintasan baru tanpa berputar dari ujung lain
      d.moveTo(pos, dt, 4);
      d.swim(dt, t, 1.1, 3);
      d.u.uCaustic.value = Math.exp(-Math.max(0, -pos.y) * 0.07) * lerp(0.35, 1.2, day);
    });

    // ---------------- paus (zona senja)
    const whaleVisible = st.camY < -36 && st.camY > -104;
    this.whale.mesh.visible = whaleVisible;
    if (whaleVisible) {
      const uu = (t - this.whaleAt) % 90;
      this.whale.moveTo(new THREE.Vector3(-75 + uu * 1.7, -64 + Math.sin(uu * 0.08) * 2.5, cam.position.z - 30), dt, 1.5);
      this.whale.swim(dt, t, 0.55, 0.8);
    }

    // ---------------- ikan
    this.sardines.mesh.visible = st.camY < -1 && st.camY > -42;
    if (this.sardines.mesh.visible) {
      this.sardines.center.set(-3.2 + Math.sin(t * 0.05) * 2, -17 + Math.sin(t * 0.1) * 0.6, cam.position.z - 12);
      this.sardines.update(t);
    }
    this.twilightFish.mesh.visible = st.camY < -26 && st.camY > -78;
    if (this.twilightFish.mesh.visible) {
      this.twilightFish.center.set(4 + Math.sin(t * 0.04) * 2, -50, cam.position.z - 13);
      this.twilightFish.update(t);
    }

    // ---------------- ubur-ubur, partikel, dasar laut
    this.bloom.update(t, st.camY);
    this.snow.points.visible = under > 0.01;
    this.snow.material.uniforms.uTime.value = t;
    this.snow.material.uniforms.uCam.value.copy(cam.position);
    this.snow.material.uniforms.uAmount.value = under * (0.7 + st.depth * 0.6);
    this.snow.material.uniforms.uGlow.value = (1 - day) * 0.5 + st.depth * 1.1;
    const burst = Math.exp(-(t - this.burstAt) * 0.7);
    this.bubbles.points.visible = under > 0.01 && burst > 0.02;
    this.bubbles.material.uniforms.uTime.value = t;
    this.bubbles.material.uniforms.uCam.value.copy(cam.position);
    this.bubbles.material.uniforms.uAmount.value = burst;
    this.seabed.group.visible = st.camY < st.floor + 45;
    if (this.seabed.group.visible) {
      this.seabed.group.position.y = st.floor - SEABED_Y;
      this.seabed.update(t);
    }

    this.renderer.render(this.scene, cam);
  }

  dispose() {
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose();
    });
    this.envs.forEach((e) => e.dispose());
    this.pmrem.dispose();
    this.renderer.dispose();
  }
}
