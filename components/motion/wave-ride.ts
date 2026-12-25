/*
 * Pindah halaman terbawa ombak: isi halaman lama tersapu, buih lewat di depannya, lalu isi halaman baru hanyut masuk dan menenang.
 * Semuanya selesai dalam sekitar satu detik, dan teks halaman barunya sudah terbaca di setengah jalan.
 *
 * Yang digerakkan hanya potongan isi yang sedang terlihat, bukan <main>: transform di <main> membuat section yang disematkan GSAP
 * (position: fixed) melompat. Gerakannya memakai properti `translate`, `rotate`, dan `opacity` supaya tidak bertabrakan dengan
 * `transform` milik GSAP & motion, dan dijalankan browser di luar skrip, jadi tetap mulus selama React menyusun halaman barunya.
 *
 * Urutannya: rideTo() → isi halaman baru terpasang (arrive, sebelum sempat digambar) → posisi gulirnya benar (settle) → masuk.
 * Dipanggil dari scroll-manager.tsx (semua tautan ke halaman lain), back-link.tsx, pencarian, dan SEA AI.
 */

/** 1 = maju (ombaknya datang dari kanan), -1 = kembali (dari kiri) */
type Direction = 1 | -1;

const FOAM = "/images/sea/foam.webp";
/** Perbandingan lebar dan tinggi gambar buihnya */
const FOAM_SHAPE = 640 / 482;
/** Lama ombaknya melintasi layar (ms) */
const CROSS = 860;
/** Halaman barunya diminta setelah sekian ms: isi yang lama sudah hampir seluruhnya tersapu */
const ASK = 220;

type Ride = {
  dir: Direction;
  /** Membuka halaman tujuannya; null = sudah diminta */
  go: (() => void) | null;
  swept: Animation[];
  /** Isi halaman baru sudah terpasang, dan posisi gulirnya sudah benar */
  here: boolean;
  placed: boolean;
  guard: number;
  current: number;
};
let ride: Ride | null = null;
let foam: HTMLImageElement | null = null;
/** Halaman yang isinya masih dimuat */
let loading = 0;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const root = () => document.documentElement;

/** Gambar buihnya disiapkan lebih dulu, jadi ombak pertama tidak datang tanpa buih */
export function primeWave() {
  if (foam) return;
  foam = new Image();
  foam.decoding = "async";
  foam.src = FOAM;
}

/** Digerakkan sebagai satu benda walaupun besar */
const WHOLE = "h1, h2, h3, h4, p, ul, dl, form, figure, article, svg, [aria-hidden=true]";

/** Panel dan bingkai: punya sudut membulat atau latar sendiri, jadi isinya tidak boleh lepas darinya */
function framed(el: Element) {
  const { borderTopLeftRadius, backgroundColor, backgroundImage } = getComputedStyle(el);
  return borderTopLeftRadius !== "0px" || backgroundImage !== "none" || !/^(transparent|rgba\(.*, 0\))$/.test(backgroundColor);
}

type Piece = { el: Element; box: DOMRect; still: boolean };

/** Isi halaman yang sedang terlihat, dipecah sampai cukup kecil untuk hanyut sendiri-sendiri */
function pieces(): Piece[] {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const found: Piece[] = [];
  const visit = (el: Element, depth: number) => {
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height || box.bottom < 0 || box.top > vh || box.right < 0 || box.left > vw || found.length >= 32) return;
    const big = box.height > vh * 0.5 || box.width > vw * 0.8;
    const words = () => [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
    const area = el.matches("main, section, footer");
    if (area || (big && depth < 14 && el.childElementCount && !el.matches(WHOLE) && !words() && !framed(el))) for (const child of el.children) visit(child, depth + 1);
    // Hiasan sebesar layar (kaustik, kanji) cukup memudar
    else found.push({ el, box, still: big && el.matches("[aria-hidden=true]") });
  };
  document.querySelectorAll("main, footer").forEach((el) => el.getClientRects().length && visit(el, 0));
  return found;
}

const foamSize = () => {
  const height = window.innerHeight * 1.3;
  return { height, width: Math.max(height * FOAM_SHAPE, window.innerWidth * 0.95) };
};

/*
 * Laju ombaknya: mengikuti kurva cosinus, tapi bagian awalnya yang paling lambat dilewati supaya klik langsung terasa.
 * `progress` = sudah sejauh mana (0..1) pada waktu k (0..1), `reachedAt` = kebalikannya untuk satu titik di layar.
 */
const SKIP = 0.14;
const lead = Math.cos(Math.PI * SKIP);
const progress = (k: number) => (lead - Math.cos(Math.PI * (SKIP + (1 - SKIP) * k))) / (1 + lead);

function reachedAt(x: number, dir: Direction) {
  const vw = window.innerWidth;
  const way = clamp((dir > 0 ? vw - x : x) / (vw + foamSize().width));
  return (Math.acos(lead - way * (1 + lead)) / Math.PI - SKIP) / (1 - SKIP);
}

/** Dua lapis buih melintas di depan halaman; yang kedua menyusul lebih jauh dan lebih samar */
function crash(dir: Direction) {
  if (!foam?.complete || !foam.naturalWidth) return;
  const { width, height } = foamSize();
  const vw = window.innerWidth;
  const sea = document.createElement("div");
  sea.className = "wave-foam";
  sea.setAttribute("aria-hidden", "true");
  const layers = [
    { late: 0, size: 1, flip: 1 },
    { late: 130, size: 1.18, flip: -1 },
  ].map(({ late, size, flip }) => {
    const img = foam!.cloneNode() as HTMLImageElement;
    img.alt = "";
    const [w, h] = [width * size, height * size];
    img.style.cssText = `width:${w}px;height:${h}px;top:${(window.innerHeight - h) / 2}px`;
    sea.append(img);
    const [near, far] = dir > 0 ? [vw, -w] : [-w, vw];
    const frames = Array.from({ length: 13 }, (_, k) => {
      const p = progress(k / 12);
      const y = height * (0.05 - 0.08 * p);
      return { transform: `translate3d(${near + (far - near) * p}px, ${y}px, 0) rotate(${(3 - 5 * p) * dir}deg) scale(${dir}, ${flip})` };
    });
    return img.animate(frames, { duration: CROSS, delay: late, fill: "both" });
  });
  document.body.append(sea);
  Promise.allSettled(layers.map((a) => a.finished)).then(() => sea.remove());
}

/** Isi halaman tertarik sedikit ke arah ombak, lalu terangkat dan terbawa */
function sweep(dir: Direction) {
  return pieces().flatMap(({ el, box, still }, i) => {
    const wild = ((i * 5) % 8) / 8;
    const front = clamp(dir > 0 ? box.right : box.left, 0, window.innerWidth);
    const delay = Math.max(0, reachedAt(front, dir) * CROSS * 0.6 - 50);
    const fade = el.animate({ opacity: 0 }, { duration: 190, delay: delay + (still ? 0 : 110), easing: "ease-in", fill: "forwards" });
    if (still) return fade;
    const drift = el.animate(
      [
        { translate: "0px 0px", rotate: "0deg", easing: "cubic-bezier(0.4, 0, 0.6, 1)" },
        { offset: 0.24, translate: `${dir * 7}px -5px`, rotate: `${dir * 0.4}deg`, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" },
        { translate: `${-dir * (window.innerWidth * 0.2 + 120)}px ${-18 - wild * 44}px`, rotate: `${-dir * (2.4 + wild * 3)}deg` },
      ],
      { duration: 310, delay, fill: "forwards" },
    );
    return [fade, drift];
  });
}

/** Isi halaman baru ikut sisa arusnya, lewat sedikit, lalu tenang di tempatnya */
function enter() {
  if (!ride) return;
  const { dir } = ride;
  finish();
  pieces().forEach(({ el, box, still }, i) => {
    const wild = ((i * 5) % 8) / 8;
    const across = clamp((box.left + box.width / 2) / window.innerWidth);
    const delay = (dir > 0 ? 1 - across : across) * 80;
    el.animate([{ offset: 0, opacity: 0 }], { duration: 340, delay, easing: "ease-out", fill: "backwards" });
    if (still) return;
    el.animate(
      [
        { translate: `${dir * (110 + wild * 60)}px ${10 + wild * 14}px`, rotate: `${dir * (1.4 + wild * 1.6)}deg`, easing: "cubic-bezier(0.16, 0.8, 0.3, 1)" },
        { offset: 0.6, translate: `${-dir * 7}px -3px`, rotate: `${-dir * 0.35}deg`, easing: "cubic-bezier(0.45, 0, 0.55, 1)" },
        { translate: "0px 0px", rotate: "0deg" },
      ],
      { duration: 860, delay, fill: "backwards" },
    );
  });
}

/** Semuanya kembali seperti biasa. Juga jaring pengaman: kalau halaman barunya tidak kunjung datang, yang lama dikembalikan */
function finish() {
  if (!ride) return;
  clearTimeout(ride.guard);
  clearInterval(ride.current);
  ride.swept.forEach((a) => a.cancel());
  ride = null;
  root().removeAttribute("data-ride");
}

/** `go` membuka halamannya. Tanpa ombak kalau tujuannya halaman yang sama, atau pengunjung meminta gerak dikurangi */
export function rideTo(href: string, go: () => void, dir: Direction = 1) {
  const same = new URL(href, window.location.href).pathname === window.location.pathname;
  if (same || document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return go();
  if (ride) {
    // Berubah pikiran di tengah jalan: tujuan yang terakhir yang dipakai, ombaknya tetap satu
    if (ride.go) ride.go = go;
    else go();
    return;
  }
  // Jaringannya lambat: lautnya terus berarus selama menunggu
  const surge = () => window.dispatchEvent(new CustomEvent("ocean:surge", { detail: dir }));
  ride = { dir, go, swept: sweep(dir), here: false, placed: false, guard: window.setTimeout(finish, 8000), current: window.setInterval(surge, 1600) };
  surge();
  crash(dir);
  window.setTimeout(() => {
    const open = ride?.go;
    if (ride) ride.go = null;
    open?.();
  }, ASK);
}

/** Isi halaman baru sudah terpasang tapi belum digambar: ditahan sampai posisi gulirnya benar */
export function arrive() {
  if (!ride) return;
  ride.here = true;
  if (ride.placed) return enter();
  root().setAttribute("data-ride", "");
  clearTimeout(ride.guard);
  ride.guard = window.setTimeout(enter, 900);
}

/** Halaman lama disimpan React untuk tombol kembali: potongannya harus sudah di tempatnya semula */
export function leave() {
  ride?.swept.forEach((a) => a.cancel());
}

/** Posisi gulir halaman baru sudah benar */
export function settle() {
  if (!ride) return;
  ride.placed = true;
  if (ride.here) enter();
  // Isinya masih dimuat: ditunggu. Halaman tanpa Arrival (404, error) langsung tampil
  else if (!loading) finish();
}

/** Dipanggil selama isi halaman masih dimuat; hasilnya dipanggil setelah isinya datang */
export function pending() {
  loading++;
  return () => {
    loading--;
  };
}
