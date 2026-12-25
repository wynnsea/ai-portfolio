/*
 * Adegan laut three.js untuk semua halaman publik. Dimuat lewat import() dinamis oleh ocean-world.tsx supaya three.js
 * tidak memperlambat tampilan pertama.
 *
 * Alur kamera (lihat dive.ts): di hero homepage kamera di atas air menghadap bulan; saat digulir, kamera menembus
 * permukaan lalu turun melewati zona cahaya → senja → tengah malam → dasar laut di footer. Halaman lain mulai langsung di
 * dalam air; saat pindah halaman kamera berenang ke kedalaman halaman baru (travelTo).
 *
 * Penghuni per kedalaman (y dunia, 1 = 1 m adegan):
 *   permukaan   lumba-lumba pemandu: muncul bernapas, lalu melompat (hero, jalurnya di leap.ts)
 *   0..−35      lumba-lumba pemandu berenang di sekitar kamera + satu keluarga lumba-lumba melintas, bola ikan sarden
 *   −30..−75    ikan zona senja, paus melintas jauh di kabut
 *   −62..−152   kawanan ubur-ubur bercahaya (jelly-bloom.ts), plankton berkilau
 *   −163        dasar laut, batu, karang lunak bercahaya, lentera batu (tōrō), lampu selam menyala
 */

import * as THREE from "three";
import { OCEAN_FRAGMENT, OCEAN_VERTEX } from "@/components/ocean/ocean-shader";
import { DOLPHIN, WHALE, buildCetacean, reflectionMaterial } from "@/components/ocean/cetacean";
import { JellyBloom } from "@/components/ocean/jelly-bloom";
import { APEX, REACH, SHOW, heroPath } from "@/components/ocean/leap";
import { Bubbles, FishSchool, MarineSnow, Seabed, Splash } from "@/components/ocean/life";
import { SEABED_Y, diveState, mixDive, underBase, type DiveState } from "@/components/ocean/dive";
import { gpuIdle, wait } from "@/components/ocean/gpu";
import { Swimmer } from "@/components/ocean/swimmer";
import { scrollTop } from "@/lib/scroll";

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

/** Lumba-lumba pemandu tidak menyelam lebih dalam dari ini; lebih dalam lagi ia tertinggal & hilang di kabut atas */
const GUIDE_FLOOR = -46;

/** Keluarga yang melintas: induk di depan, lalu yang kedua dengan anaknya menempel di sampingnya. Posisi relatif (m) */
const FAMILY = [
  { x: 0, y: 0, z: 0, scale: 0.95 },
  { x: -2.6, y: -0.8, z: -1.9, scale: 0.9 },
  { x: -2.35, y: -0.2, z: -1.1, scale: 0.55 },
];
/** Laju keluarga itu melintas (m/s) */
const CROSS = 2.3;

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

  private guide!: Swimmer;
  /** Pantulan pemandu di permukaan air */
  private mirror!: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  /** false = beraksi di permukaan (hero), true = berenang di sekitar kamera */
  private escorting: boolean;
  /** Detik sejak pertunjukan di hero dimulai */
  private showTime = 1.2;
  /** Sudut umpan di jalan putar pemandu (lihat lap) */
  private lure = 0.6;
  private pod!: Swimmer[];
  private crossing = { at: -100, dir: -1, y: 0 };
  private whale!: Swimmer;
  private clip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.02);
  private splashes = Array.from({ length: 5 }, () => new Splash());
  private splashColor = new THREE.Color();
  private splashIdx = 0;
  /** Moncong & ekor pemandu ada di atas air pada frame sebelumnya */
  private wet = { head: false, tail: false };
  private sardines!: FishSchool;
  private twilightFish!: FishSchool;
  private bloom!: JellyBloom;
  private snow!: MarineSnow;
  private bubbles!: Bubbles;
  private seabed!: Seabed;

  /** Tengah lompatan lumba-lumba di hero */
  private stage = new THREE.Vector3();
  private state: DiveState;
  private smoothScroll = -1;
  /** Asal & progres (0..1) perjalanan kamera saat pindah halaman; 1 = sudah sampai */
  private from: DiveState;
  private travel = 1;
  private now = 0;
  private whaleAt = 0;
  private maxScroll = 1;
  /** Tinggi layar (px) */
  private vh = window.innerHeight;
  private lastCamY = 1.9;
  /** Laju turun-naik kamera (m/s, negatif = menyelam) */
  private sink = 0;
  /** Setengah lebar pandangan pada jarak 1 m dari kamera */
  private halfW = 0.5;
  /** Digambar sebagai satu momen diam (reduced motion) */
  private still = false;
  private burstAt = -100;
  day = 0;
  dayTarget = 0;
  pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  quality: number;

  /** Penghuni lautnya baru dibuat di `prepare()` */
  constructor(
    canvas: HTMLCanvasElement,
    private context: WebGL2RenderingContext,
    private opts: OceanSceneOptions,
    /** Kedalaman awal halaman (y); null = homepage (lihat diveStart) */
    private start: number | null = null,
  ) {
    this.state = this.from = diveState(0, 1, 1, start);
    this.escorting = start !== null;
    this.lastCamY = this.state.camY;
    if (start !== null) this.burstAt = 0; // baru tercebur: sisa gelembung naik saat halaman dibuka
    this.callWhale();
    this.quality = opts.mobile ? 0.55 : 0.75;
    this.renderer = new THREE.WebGLRenderer({ canvas, context });
    this.renderer.toneMapping = THREE.CustomToneMapping;
    this.renderer.localClippingEnabled = true;
    // Memeriksa kesalahan shader memaksa browser menunggu kartu grafis; di produksi tidak perlu
    this.renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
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
  }

  /**
   * Semua penghuni laut, dibuat satu per satu. Tiap `yield` memberi halaman kesempatan menggambar dulu: kalau dibuat
   * sekaligus, halaman membeku sekitar setengah detik tepat saat animasi pembukanya berjalan. `yield true` = langkah tadi
   * memakai kartu grafis, jadi tunggu sampai ia senggang.
   */
  private *build(): Generator<true | undefined> {
    const { opts, pmrem, scene } = this;

    // Environment map (pantulan kulit basah): atas/bawah air × malam/siang
    const ub = (d: number, day: number, up: number, k = 1) => underBase(d, day, up).map((v) => v * k);
    const moonDir = orbDirection(window.innerWidth, window.innerHeight, 0);
    const sunDir = orbDirection(window.innerWidth, window.innerHeight, 1);
    this.envs.push(gradientEnv(pmrem, [0.002, 0.005, 0.012], [0.022, 0.05, 0.09], [0.004, 0.014, 0.026], moonDir, [0.7, 0.78, 0.9]));
    yield true;
    this.envs.push(gradientEnv(pmrem, [0.035, 0.16, 0.42], [0.38, 0.6, 0.78], [0.008, 0.05, 0.1], sunDir, [1.5, 1.42, 1.3]));
    yield true;
    this.envs.push(gradientEnv(pmrem, ub(4, 0, 0.9, 3), ub(4, 0, 0), ub(4, 0, -0.9), moonDir, [0.1, 0.25, 0.4]));
    yield true;
    this.envs.push(gradientEnv(pmrem, ub(4, 1, 0.9, 3), ub(4, 1, 0), ub(4, 1, -0.9), sunDir, [0.4, 0.9, 1.4]));
    yield true;

    // Lumba-lumba
    const dolphinGeo = buildCetacean(DOLPHIN, opts.mobile ? "low" : "high");
    this.guide = new Swimmer(dolphinGeo);
    (this.guide.mesh.material as THREE.MeshPhysicalMaterial).clippingPlanes = [this.clip];
    this.mirror = new THREE.Mesh(dolphinGeo, reflectionMaterial(this.guide.u));
    this.mirror.frustumCulled = false;
    this.guide.mesh.add(this.mirror);
    scene.add(this.guide.mesh);
    yield;
    const podGeo = opts.mobile ? dolphinGeo : buildCetacean(DOLPHIN, "low");
    this.pod = FAMILY.map((f) => new Swimmer(podGeo, f.scale));
    scene.add(...this.pod.map((p) => p.mesh));
    yield;
    this.whale = new Swimmer(buildCetacean(WHALE, "low"), 6.5, WHALE);
    scene.add(this.whale.mesh, ...this.splashes.map((s) => s.group));
    yield;

    // Ikan, ubur-ubur, partikel, dasar laut
    this.sardines = new FishSchool(opts.mobile ? 70 : 170, 0xffffff, 3.2);
    this.twilightFish = new FishSchool(opts.mobile ? 40 : 90, 0x6f8fb0, 2.6);
    scene.add(this.sardines.mesh, this.twilightFish.mesh);
    yield;
    this.bloom = new JellyBloom(opts.mobile ? 9 : 16, -62, -152, opts.mobile);
    scene.add(this.bloom.group);
    yield;
    this.snow = new MarineSnow(opts.mobile ? 700 : 1600);
    this.bubbles = new Bubbles(opts.mobile ? 60 : 120);
    scene.add(this.snow.points, this.bubbles.points);
    yield;
    this.seabed = new Seabed();
    yield* this.seabed.build(-6);
  }

  /**
   * Membuat dan menyiapkan semua penghuni laut sebelum adegannya ditampilkan. Tanpa ini halaman tersendat 50–120 ms setiap
   * kali hewan baru masuk layar: shadernya baru dikompilasi dan bentuknya baru dikirim ke kartu grafis saat itu juga.
   */
  async prepare(gone: () => boolean) {
    const { renderer, scene, camera, context } = this;
    for (const usedGpu of this.build()) {
      await (usedGpu ? gpuIdle(context) : wait());
      if (gone()) return;
    }
    this.resize();
    this.move(0, 0); // cahaya, kabut, dan pantulan ikut menentukan shadernya
    // Dasar laut membawa cahaya sendiri (lentera) dan hanya terlihat di dekatnya, jadi shadernya disiapkan terpisah dengan
    // cahaya itu, baru dimasukkan ke laut
    const floor = this.seabed.group;
    floor.visible = true;
    await Promise.race([Promise.all([renderer.compileAsync(scene, camera), renderer.compileAsync(floor, camera, scene)]), wait(6000)]);
    scene.add(floor);
    // Lalu digambar sekali di sudut kanvas yang masih tersembunyi, satu kelompok per giliran
    const things = scene.children.filter((o) => !("isLight" in o) && o !== camera);
    const shown = new Map<THREE.Object3D, [boolean, boolean]>();
    things.forEach((thing) => thing.traverse((o) => shown.set(o, [o.visible, o.frustumCulled])));
    for (const thing of things) {
      await gpuIdle(context);
      if (gone()) return;
      things.forEach((o) => (o.visible = false));
      thing.traverse((o) => {
        o.visible = true;
        o.frustumCulled = false;
      });
      renderer.setViewport(0, 0, 8, 8);
      renderer.render(scene, camera);
    }
    await gpuIdle(context);
    shown.forEach(([visible, culled], o) => {
      o.visible = visible;
      o.frustumCulled = culled;
    });
    this.resize();
  }

  /** Ukuran kanvas, batas scroll, dan titik lompat lumba-lumba */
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
    this.halfW = tan * (w / h);
    this.bloom.resize(this.halfW, (2 * tan) / this.renderer.domElement.height, -6);
    // Lompatan sejauh mungkin ke kanan (judul ada di kiri) selama titik masuk airnya masih di layar; di layar tegak di
    // tengah. Jaraknya tetap supaya ukuran & tingginya pas di layar apa pun
    const dist = isTall(w, h) ? 20 : 12.5;
    this.stage.set(Math.max(0, this.halfW * dist - REACH - 0.75), 0, -dist);
    this.measure();
  }

  /** Batas scroll. Dipanggil juga saat konten selesai dimuat (tinggi halaman berubah) */
  measure() {
    this.vh = window.innerHeight;
    this.maxScroll = Math.max(1, document.documentElement.scrollHeight - this.vh);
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
    this.still = true;
  }

  /** Di halaman yang mulai di zona paus: paus sudah hampir masuk layar saat pengunjung tiba, bukan menunggu ±30 detik */
  private callWhale() {
    if (this.start !== null && this.start < -40 && this.start > -100 && !this.whale?.mesh.visible) this.whaleAt = this.now - 27;
  }

  /** Jalan putar pemandu di depan kamera: melintas dekat ke satu arah, kembali di kejauhan */
  private lap(a: number, out: THREE.Vector3) {
    return out.set(
      Math.cos(a) * clamp(this.halfW * 10.5, 2.8, 7.5),
      clamp(this.state.camY - 0.7 + Math.sin(a * 2 + 0.7) * 0.8, GUIDE_FLOOR, -1.1),
      this.camera.position.z - 10.2 + Math.sin(a) * 2.9,
    );
  }

  private moveGuide(dt: number, t: number) {
    const { guide, state: st } = this;
    guide.mesh.visible = st.camY > GUIDE_FLOOR - 16;
    if (!guide.mesh.visible) return;

    if (this.still) {
      // Satu momen diam: di puncak lompatan, atau melintas di depan kamera
      this.escorting = st.hero > 0.5;
      if (this.escorting) guide.enter((k, o) => this.lap(1.1 + k * 0.4, o), 0);
      else {
        guide.enter((k, o) => heroPath(k, this.stage, o), APEX);
        const exit = heroPath(APEX - 0.62, this.stage, new THREE.Vector3());
        this.splashes[0].trigger(exit, t - 0.62, 0.8);
      }
      return guide.pose(0, t);
    }

    // Pergantian peran hanya saat seluruh badannya di dalam air: lompatan yang sedang berjalan diselesaikan dulu
    const hidden = Math.max(guide.head.y, guide.tail.y) < -0.45;
    if (!this.escorting && st.hero > 0.42 && (hidden || !guide.placed)) {
      this.escorting = true;
      // Kamera masih di atas air, jadi ia belum terlihat: siap di jalan putarnya (sudah menukik kalau halaman digulir
      // cepat), supaya ada saat kamera masuk air
      if (st.camY > 0) {
        this.lure = 0.9;
        guide.enter((k, o) => {
          this.lap(this.lure + k * 0.4, o);
          return o.setY(Math.min(-0.7, o.y + k * this.sink));
        }, 0);
      }
    } else if (this.escorting && st.hero < 0.5 && st.camY > 0) {
      this.escorting = false;
      this.showTime = 0;
    }

    if (!this.escorting) {
      this.showTime += dt;
      guide.follow((k, o) => heroPath(k, this.stage, o), this.showTime, dt);
      const air = guide.head.y > 0.3;
      const rush = this.showTime % SHOW > APEX - 1.8 && !air;
      // Muncul bernapas dengan kayuhan pelan (sirip ekornya tidak menampar permukaan), lalu mengayuh kuat sebelum melompat
      guide.pose(dt, t, air ? 0.3 : rush ? 1.25 : 0.5, air ? 0.95 : 1);
      return;
    }

    // Umpan selalu sedikit di depan moncongnya, jadi ia terus berenang dan tidak pernah berputar di tempat
    const goal = new THREE.Vector3();
    for (let i = 0; i < 60 && this.lap(this.lure, goal).distanceTo(guide.head) < 3.4; i++) this.lure += 0.04;
    const calm = this.travel >= 1 && Math.abs(this.sink) < 4;
    if (!guide.placed || (calm && goal.distanceTo(guide.head) > 22)) {
      // Tertinggal jauh (pindah halaman, atau digulir sangat cepat): datang lagi dari balik tepi layar
      this.lure = 0.5;
      this.lap(this.lure, goal);
      const from = goal.clone().setX(this.halfW * (this.camera.position.z - goal.z) + 0.4);
      guide.place(from, goal.clone().sub(from).setY(0));
    }
    // Halaman sedang digulir: ia menukik (atau naik) mendahului kamera
    if (st.camY > GUIDE_FLOOR) goal.y += this.sink * 0.6;
    guide.chase(goal, dt, Math.abs(this.sink));
    guide.pose(dt, t, clamp(guide.speed / 2.2, 1, 1.35));
  }

  /** Air tersibak saat moncong & ekornya menembus permukaan, sekuat lajunya; muncul pelan = mengembuskan napas */
  private splashGuide(t: number, day: number, under: number) {
    const { guide, wet } = this;
    const above = { head: guide.head.y > 0, tail: guide.tail.y > 0 };
    if (under < 0.5 && !this.escorting && !this.still) {
      const force = clamp(Math.abs(guide.dir.y) * guide.speed * 0.16);
      const push = guide.dir.clone().multiplyScalar(guide.speed * 0.22).setY(0);
      if (above.head !== wet.head) {
        if (force > 0.4) this.splash(guide.head, t, force, push);
        else if (above.head) {
          // Lubang napas ada di atas kepala, sedikit di belakang moncong
          const nose = guide.head.clone().addScaledVector(guide.dir, -0.36);
          this.splash(guide.head, t, 0.12, push);
          this.splash(nose.setY(0.2), t + 0.12, 1, push.multiplyScalar(2.2), true);
        }
      }
      if (above.tail !== wet.tail && force > 0.4) this.splash(guide.tail, t, force * 0.55, push);
    }
    this.wet = above;
    this.splashColor.setRGB(lerp(0.42, 0.95, day), lerp(0.54, 0.97, day), lerp(0.7, 1, day));
    this.splashes.forEach((s) => s.update(t, this.splashColor, under < 0.9));
  }

  private splash(at: THREE.Vector3, t: number, force: number, push?: THREE.Vector3, blow = false) {
    this.splashes[this.splashIdx].trigger(at, t, force, push, blow);
    this.splashIdx = (this.splashIdx + 1) % this.splashes.length;
  }

  /**
   * Satu keluarga lumba-lumba melintas di kedalaman yang tetap: saat digulir mereka tertinggal di tempatnya, bukan ikut
   * turun bersama kamera. Setelah lewat, mereka datang lagi dari sisi lain di kedalaman kamera saat itu.
   */
  private movePod(dt: number, t: number, day: number) {
    const { camY } = this.state;
    const visible = camY < -2 && camY > -38;
    const wide = this.halfW * 18 + 4;
    let c = this.crossing;
    if (visible && (this.still || t - c.at > (2 * wide) / CROSS + 4 || Math.abs(camY - c.y) > 10)) {
      c = this.crossing = { at: this.still ? t - wide / CROSS : t, dir: this.still ? 1 : -c.dir, y: Math.min(-2.2, camY - 1.1) };
    }
    this.pod.forEach((d, i) => {
      d.mesh.visible = visible;
      if (!visible) return;
      const f = FAMILY[i];
      const path = (k: number, o: THREE.Vector3) => {
        const run = (k - c.at) * CROSS + f.x;
        return o.set(
          c.dir * (run - wide),
          c.y + f.y + Math.sin(run * 0.32 + (i ? 1 : 0)) * 0.45,
          this.camera.position.z - 13 + f.z + Math.sin(run * 0.2) * 0.9,
        );
      };
      if (this.still) d.enter(path, t);
      else d.follow(path, t, dt);
      d.pose(this.still ? 0 : dt, t);
      d.u.uCaustic.value = this.dapple(d.head.y, day);
    });
  }

  /** Pola cahaya matahari/bulan di kulit: terang dekat permukaan, hilang di kedalaman */
  private dapple(y: number, day: number) {
    return Math.exp(-Math.max(0, -y) * 0.07) * lerp(0.35, 1.2, day);
  }

  frame(dt: number, t: number) {
    this.move(dt, t);
    this.renderer.render(this.scene, this.camera);
  }

  /** Kamera, cahaya, dan semua penghuni laut ke posisinya di waktu `t` */
  private move(dt: number, t: number) {
    const target = scrollTop();
    this.smoothScroll = this.smoothScroll < 0 ? target : this.smoothScroll + (target - this.smoothScroll) * clamp(dt * 8);
    const goal = diveState(this.smoothScroll, this.vh, this.maxScroll, this.start);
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
    if (dt > 0) this.sink += ((st.camY - this.lastCamY) / dt - this.sink) * clamp(dt * 8);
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

    // ---------------- lumba-lumba & paus
    this.moveGuide(dt, t);
    this.guide.u.uCaustic.value = under * this.dapple(this.guide.head.y, day);
    this.guide.u.uRim.value = lerp(1.1, 0.25, day) * (1 - under * 0.6);
    // Pantulan langit di atas air, pantulan air (kebiruan) di bawahnya
    const fill = this.guide.u.uFill.value.setScalar(lerp(0.12, 0.34, day)).lerp(waterTint.multiplyScalar(0.14 * atten), under);
    this.pod.forEach((d) => d.u.uFill.value.copy(fill));
    // Kamera di atas air: yang di bawah garis air tidak terlihat. Kamera di dalam air: yang di atasnya tidak terlihat
    this.clip.normal.y = under < 0.5 ? 1 : -1;
    this.mirror.visible = under < 0.5;
    this.mirror.material.uniforms.uInk.value.setRGB(lerp(0.004, 0.05, day), lerp(0.007, 0.085, day), lerp(0.012, 0.13, day));
    this.splashGuide(t, day, under);
    this.movePod(dt, t, day);

    const whaleVisible = st.camY < -36 && st.camY > -104;
    this.whale.mesh.visible = whaleVisible;
    if (whaleVisible) {
      const path = (k: number, o: THREE.Vector3) => {
        const uu = (((k - this.whaleAt) % 90) + 90) % 90;
        return o.set(-75 + uu * 1.7, -64 + Math.sin(uu * 0.08) * 2.5, cam.position.z - 30);
      };
      if (this.still) this.whale.enter(path, t);
      else this.whale.follow(path, t, dt);
      this.whale.pose(this.still ? 0 : dt, t, 0.8);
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

    this.still = false;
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
