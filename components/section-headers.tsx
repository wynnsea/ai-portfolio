"use client";

/*
 * Header pembuka tiap section homepage. Sengaja dibuat berbeda-beda (layout + gerak GSAP)
 * supaya tiap section punya karakter sendiri, tapi tetap memakai token warna, font, dan ritme yang sama.
 *
 * Aturan bersama:
 * - Semua animasi hanya jalan di (prefers-reduced-motion: no-preference). Tanpa JS / reduce motion, header tampil statis.
 * - Animasi masuk dipicu sekali saat header masuk viewport; efek "scrub" (ikut scroll) dipakai tipis-tipis saja.
 * - Elemen dekoratif selalu aria-hidden. SplitText otomatis menambah aria-label pada judul yang dipecah.
 */

import { useRef, type CSSProperties } from "react";
import Image from "next/image";
import { gsap, ScrollTrigger, SplitText, useGSAP, EASE, MOTION_OK } from "@/lib/gsap";

const pad = (n: number) => String(n).padStart(2, "0");

const labelClass = "text-xs uppercase tracking-[0.25em] text-secondary";
/*
 * Ukuran judul TIDAK boleh ditumpuk: urutan CSS Tailwind tidak mengikuti urutan class, jadi
 * `${titleClass} text-[clamp(...)]` membuat salah satu ukuran kalah diam-diam.
 * Butuh ukuran lain? Pakai titleStyle + ukuran sendiri.
 */
const titleStyle = "font-light leading-[0.95] tracking-[-0.05em]";
const titleClass = `text-[clamp(3rem,9vw,7rem)] ${titleStyle}`;

/** Judul berhuruf Jepang (mis. プロジェクト) jauh lebih lebar per huruf, jadi diberi ukuran lebih kecil */
const isCjk = (s: string) => /[\u3040-\u30ff\u3400-\u9fff]/.test(s);

/** Pemicu standar: animasi masuk sekali ketika bagian atas header mencapai 82% tinggi layar */
const enter = (trigger: Element) => ({ trigger, start: "top 82%", once: true });

/** Jalankan setup GSAP hanya bila animasi diizinkan; semuanya dibersihkan otomatis saat unmount */
function useHeaderMotion(setup: (root: HTMLDivElement) => void) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => setup(root));
      return () => mm.revert();
    },
    { scope: ref },
  );
  return ref;
}

/** Pecah teks jadi huruf/kata/baris dan animasikan; dipecah ulang otomatis saat font termuat atau layar berubah */
function splitReveal(
  target: Element | null,
  type: "chars" | "words" | "lines",
  build: (parts: Element[], self: SplitText) => gsap.core.Animation,
  /** false untuk efek yang keluar dari kotak huruf (gelombang, blur, putar 3D) */
  masked = true,
) {
  if (!target) return;
  SplitText.create(target, {
    type: type === "lines" ? "lines" : `words,${type}`,
    ...(masked ? { mask: type } : {}),
    // Kelas mask jadi "split-*-mask"; diberi ruang vertikal di globals.css supaya ekor huruf (y, g, k) tidak terpotong
    charsClass: "split-char",
    wordsClass: "split-word",
    linesClass: "split-line",
    autoSplit: true,
    onSplit: (self) => build(self[type], self),
  });
}

/* -------------------------------------------------------------------------- */
/* 02 · Tentang Saya: judul editorial dengan foto kecil di tengah kalimat,      */
/* ditemani daftar fakta singkat (peran, domisili, fokus, bahasa) di kanan       */
/* -------------------------------------------------------------------------- */

export function AboutHeader({
  label,
  title,
  titleJp,
  photo,
  facts,
}: {
  label: string;
  title: string;
  titleJp: string;
  /** Potret untuk "pil" foto di dalam judul */
  photo: string;
  facts: { label: string; value: string }[];
}) {
  // Foto diselipkan setelah kata pertama; judul satu kata (mis. bahasa Jepang) → foto di akhir
  const [first, ...rest] = title.split(" ");
  const ref = useHeaderMotion((root) => {
    const q = gsap.utils.selector(root);
    const tl = gsap.timeline({ scrollTrigger: enter(root), defaults: { ease: EASE } });
    tl.from(q("[data-rule]"), { scaleX: 0, duration: 1.4, ease: "power3.inOut" }, 0)
      .from(q("[data-word]"), { yPercent: 110, duration: 1.3, stagger: 0.12 }, 0.15)
      .from(q("[data-pill]"), { width: 0, autoAlpha: 0, duration: 1.2, ease: "power4.inOut" }, 0.35)
      .from(q("[data-fact]"), { autoAlpha: 0, x: 24, duration: 1, stagger: 0.08 }, 0.5)
      .from(q("[data-jp]"), { autoAlpha: 0, duration: 1.2 }, 0.6);
  });

  const pill = (
    <span
      data-pill
      aria-hidden
      className="relative mx-[0.12em] inline-block h-[0.78em] w-[1.55em] overflow-hidden rounded-full bg-accent/40 align-[-0.06em] ring-1 ring-line"
    >
      <Image src={photo} alt="" fill sizes="160px" className="object-cover object-[32%_40%] scale-[1.7]" />
    </span>
  );

  return (
    <div ref={ref} className="relative">
      <div className="flex items-center justify-between gap-6 pb-5">
        <p className={labelClass}>{label}</p>
        <p data-jp className="font-jp text-sm tracking-[0.4em] text-secondary">
          {titleJp}
        </p>
      </div>
      <div data-rule aria-hidden className="h-px origin-left bg-primary/40" />

      <div className="mt-10 grid gap-10 md:mt-14 lg:grid-cols-12 lg:items-end lg:gap-12">
        <h2 className={`${titleClass} lg:col-span-8`}>
          <span className="inline-block overflow-hidden pb-[0.1em] align-bottom">
            <span data-word className="inline-block">
              {first}
            </span>
          </span>
          {rest.length > 0 ? (
            <>
              {pill}
              <span className="inline-block overflow-hidden pb-[0.1em] align-bottom">
                <span data-word className="inline-block italic">
                  {rest.join(" ")}
                </span>
              </span>
            </>
          ) : (
            pill
          )}
        </h2>

        <dl className="border-t border-line font-sans text-sm lg:col-span-4">
          {facts.map((f) => (
            <div data-fact key={f.label} className="flex items-baseline justify-between gap-6 border-b border-line py-3">
              <dt className="shrink-0 text-[11px] uppercase tracking-[0.2em] text-secondary">{f.label}</dt>
              <dd className="text-right text-primary">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 03 · Proyek: gaya gambar kerja (technical drawing). Judul diberi garis ukur:  */
/* lebarnya = jumlah proyek, tingginya = rentang tahun. Garis tumbuh dari label */
/* di tengah ke kedua ujung, lalu tanda ujungnya muncul.                        */
/* -------------------------------------------------------------------------- */

/** Ujung garis ukur: tanda tegak lurus + coretan miring 45° seperti gambar teknik */
function DimensionEnd({ vertical = false }: { vertical?: boolean }) {
  return (
    <span data-tick className={`relative shrink-0 bg-current ${vertical ? "h-px w-4" : "h-4 w-px"}`}>
      <span
        className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-current ${vertical ? "h-px w-2.5" : "h-2.5 w-px"}`}
      />
    </span>
  );
}

export function ProjectsHeader({
  label,
  title,
  description,
  countLabel,
  years,
}: {
  label: string;
  title: string;
  description: string;
  /** Jumlah proyek yang sudah diformat, mis. "5 projects" */
  countLabel: string;
  /** Rentang tahun proyek, mis. "2024–2026". Kosong = garis ukur tegak tidak ditampilkan */
  years?: string;
}) {
  const ref = useHeaderMotion((root) => {
    const q = gsap.utils.selector(root);
    splitReveal(q("h2")[0], "chars", (chars) =>
      gsap.from(chars, { yPercent: 105, duration: 1.2, ease: EASE, stagger: 0.035, scrollTrigger: enter(root) }),
    );
    const tl = gsap.timeline({ scrollTrigger: enter(root) });
    tl.from(q("[data-dim]"), { autoAlpha: 0, duration: 0.4 }, 0.3)
      .from(q("[data-hline]"), { scaleX: 0, duration: 0.9, ease: "power3.inOut" }, 0.35)
      .from(q("[data-vline]"), { scaleY: 0, duration: 0.9, ease: "power3.inOut" }, 0.5)
      .from(q("[data-tick]"), { scale: 0, duration: 0.45, stagger: 0.05, ease: "back.out(2.5)" }, 1.05);
    const count = q("[data-count]")[0];
    if (count) {
      tl.from(count, { duration: 1, scrambleText: { text: count.textContent ?? "", chars: "0123456789", speed: 0.6 } }, 0.3);
    }
    splitReveal(q("[data-desc]")[0], "lines", (lines) =>
      gsap.from(lines, { yPercent: 100, duration: 1.1, delay: 0.55, ease: EASE, stagger: 0.08, scrollTrigger: enter(root) }),
    );
  });

  return (
    <div ref={ref} className="relative">
      <p className={labelClass}>{label}</p>

      <div className="mt-10 grid gap-10 md:mt-14 lg:grid-cols-12 lg:items-end lg:gap-12">
        <div className="lg:col-span-7">
          {/* Ruang atas & kanan judul dipakai garis ukur */}
          <div className="relative inline-block max-w-full pr-10 pt-10 md:pr-14 md:pt-12">
            <div
              aria-hidden
              data-dim
              className="absolute left-0 right-10 top-0 flex h-10 items-center gap-2 text-secondary md:right-14 md:h-12"
            >
              <DimensionEnd />
              <span data-hline className="h-px flex-1 origin-right bg-current opacity-60" />
              <span data-count className="shrink-0 px-1 font-sans text-[11px] tabular-nums tracking-[0.12em]">
                {countLabel}
              </span>
              <span data-hline className="h-px flex-1 origin-left bg-current opacity-60" />
              <DimensionEnd />
            </div>

            {/* Section utama, jadi judulnya paling besar */}
            <h2 className={`${titleStyle} ${isCjk(title) ? "text-[clamp(2.75rem,7vw,6rem)]" : "text-[clamp(3.5rem,12vw,10rem)]"}`}>
              {title}
            </h2>

            {years && (
              <div
                aria-hidden
                data-dim
                className="absolute bottom-0 right-0 top-10 flex w-10 flex-col items-center gap-2 text-secondary md:top-12 md:w-14"
              >
                <DimensionEnd vertical />
                <span data-vline className="w-px flex-1 origin-bottom bg-current opacity-60" />
                <span className="shrink-0 py-1 font-sans text-[11px] tabular-nums tracking-[0.12em] [writing-mode:vertical-rl]">
                  {years}
                </span>
                <span data-vline className="w-px flex-1 origin-top bg-current opacity-60" />
                <DimensionEnd vertical />
              </div>
            )}
          </div>
        </div>

        <p data-desc className="max-w-md text-sm leading-relaxed text-secondary lg:col-span-5 lg:pb-3">
          {description}
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Kredensial: kolom kiri yang menempel (sticky) di samping daftar sertifikat.  */
/* Jumlah tampil sebagai (04) seperti section lain; segel berputar hanya hiasan */
/* (kanji 証, tanpa angka) supaya tidak tertukar dengan nomor section.          */
/* -------------------------------------------------------------------------- */

export function CertificationsHeader({
  label,
  title,
  count,
  description,
  ring,
  categories,
}: {
  label: string;
  title: string;
  count: number;
  description: string;
  /** Teks yang melingkar di segel */
  ring: string;
  /** Kategori sertifikat (unik), tampil sebagai chip */
  categories: string[];
}) {
  const ref = useHeaderMotion((root) => {
    const q = gsap.utils.selector(root);
    // Cincin teks berputar mengikuti scroll
    gsap.to(q("[data-ring]"), {
      rotation: 220,
      ease: "none",
      scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: 1 },
    });
    const labelEl = q("[data-label]")[0];
    if (labelEl) {
      gsap.from(labelEl, {
        duration: 1.2,
        scrambleText: { text: labelEl.textContent ?? "", chars: "資格証明01", speed: 0.5 },
        scrollTrigger: enter(root),
      });
    }
    splitReveal(q("h2")[0], "chars", (chars) =>
      gsap.from(chars, {
        autoAlpha: 0,
        filter: "blur(10px)",
        yPercent: 30,
        duration: 1.1,
        delay: 0.2,
        ease: EASE,
        stagger: 0.035,
        scrollTrigger: enter(root),
      }),
      false,
    );
    gsap.from(q("[data-fade]"), { autoAlpha: 0, y: 18, duration: 1, delay: 0.5, stagger: 0.12, ease: EASE, scrollTrigger: enter(root) });
    gsap.from(q("[data-seal]"), { scale: 0.6, autoAlpha: 0, duration: 1.3, delay: 0.6, ease: "back.out(1.6)", scrollTrigger: enter(root) });
  });

  return (
    <div ref={ref} className="relative">
      <p data-label className={labelClass}>
        {label}
      </p>
      {/* Kolom kiri sempit (sticky), jadi judul lebih kecil dari section lain. Jumlah di luar h2
          supaya tidak ikut dipecah SplitText dan tidak turun ke baris sendiri. */}
      <div className="mt-5 flex items-start gap-2 md:gap-3">
        <h2 className={`${titleStyle} text-[clamp(3rem,8.5vw,5rem)] lg:text-[clamp(3.5rem,6vw,5.25rem)]`}>{title}</h2>
        <span data-fade aria-hidden className="mt-1 shrink-0 text-lg text-secondary md:text-2xl">
          ({pad(count)})
        </span>
      </div>
      <p data-fade className="mt-6 max-w-sm text-sm leading-relaxed text-secondary">
        {description}
      </p>
      {categories.length > 0 && (
        <ul data-fade className="mt-6 flex flex-wrap gap-1.5">
          {categories.map((c) => (
            <li key={c} className="rounded-full bg-tertiary px-3 py-1 font-sans text-[11px] text-primary">
              {c}
            </li>
          ))}
        </ul>
      )}

      {/* Segel hiasan: cincin teks berputar ikut scroll, kanji 証 ("bukti") di tengah */}
      <div data-seal aria-hidden className="relative mt-12 hidden size-32 lg:block">
        <svg data-ring viewBox="0 0 200 200" className="absolute inset-0 size-full text-secondary">
          <defs>
            <path id="cert-ring-path" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
          </defs>
          <text className="fill-current text-[12px] uppercase tracking-[0.2em]">
            <textPath href="#cert-ring-path" textLength="486" lengthAdjust="spacing">
              {ring}
            </textPath>
          </text>
        </svg>
        <div className="absolute inset-[27%] grid place-items-center rounded-full bg-primary font-jp text-2xl text-white">証</div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 07 · Kegiatan: jumlah kegiatan ditulis sebagai turus 正 (cara orang Jepang   */
/* menghitung: satu huruf = lima coretan). Coretan digambar satu per satu,      */
/* menggantikan angka besar yang dulu mudah tertukar dengan nomor section.     */
/* -------------------------------------------------------------------------- */

/** Lima coretan 正 sesuai urutan menulisnya, sedikit melengkung supaya terasa ditulis tangan */
const TALLY_STROKES = [
  "M14 16 Q 50 12 86 15", // 一 atas
  "M50 16 Q 52 50 50 86", // 丨 tengah
  "M51 50 Q 65 48 80 49", // ─ kanan tengah
  "M25 51 Q 24 68 26 86", // 丨 kiri bawah
  "M8 87 Q 50 83 92 85", // 一 bawah
];

function Tally({ count }: { count: number }) {
  const glyphs = Array.from({ length: Math.ceil(count / 5) }, (_, g) => Math.min(5, count - g * 5));
  return (
    <span aria-hidden className="flex items-end gap-[0.1em]">
      {glyphs.map((strokes, g) => (
        <svg key={g} viewBox="0 0 100 100" className="size-[0.72em] shrink-0 overflow-visible">
          {TALLY_STROKES.slice(0, strokes).map((d) => (
            <path key={d} data-stroke d={d} fill="none" stroke="currentColor" strokeWidth="7.5" strokeLinecap="round" />
          ))}
        </svg>
      ))}
    </span>
  );
}

export function ActivitiesHeader({
  label,
  title,
  count,
  countLabel,
  description,
}: {
  label: string;
  title: string;
  count: number;
  /** Jumlah kegiatan yang sudah diformat, mis. "6 activities" */
  countLabel: string;
  description: string;
}) {
  const ref = useHeaderMotion((root) => {
    const q = gsap.utils.selector(root);
    splitReveal(q("h2")[0], "words", (words) =>
      gsap.from(words, { yPercent: 110, duration: 1.2, ease: EASE, stagger: 0.08, scrollTrigger: enter(root) }),
    );
    const tl = gsap.timeline({ scrollTrigger: enter(root) });
    tl.from(q("[data-fade]"), { autoAlpha: 0, y: 16, duration: 1, ease: EASE, stagger: 0.1 }, 0.15)
      // Turus ditulis coretan demi coretan, seperti menghitung kegiatan satu per satu
      .from(q("[data-stroke]"), { drawSVG: "0% 0%", duration: 0.3, ease: "power2.inOut", stagger: 0.17 }, 0.5)
      .from(q("[data-count]"), { autoAlpha: 0, y: 8, duration: 0.8, ease: EASE }, ">-0.1");
  });

  return (
    <div ref={ref} className="relative grid gap-y-8 lg:grid-cols-12 lg:gap-x-12">
      <p className={`${labelClass} lg:col-span-6`}>{label}</p>

      {/* Judul & turus memakai ukuran huruf yang sama, jadi turus ikut membesar/mengecil */}
      <div className="flex flex-wrap items-end gap-x-[0.24em] gap-y-4 text-[clamp(3.5rem,12vw,10rem)] lg:col-span-12 lg:row-start-2 lg:mt-4">
        <h2 className={titleStyle}>{title}</h2>
        {count > 0 && (
          <span className="relative mb-[0.1em] text-primary">
            <Tally count={count} />
            <span
              data-count
              className="absolute left-0 top-full mt-3 whitespace-nowrap font-sans text-xs tracking-[0.12em] text-secondary"
            >
              {countLabel}
            </span>
          </span>
        )}
      </div>

      {/* Di layar lebar deskripsi naik ke kanan atas; urutan baca (label, judul, deskripsi) tetap */}
      <p
        data-fade
        className="max-w-sm text-sm leading-relaxed text-secondary lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:self-end"
      >
        {description}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 08 · Tulisan: kertas naskah Jepang (genkō yōshi). Judul diketik huruf demi  */
/* huruf ke dalam kotak, lalu kursor berkedip di kotak kosong berikutnya.      */
/* -------------------------------------------------------------------------- */

/** Jumlah kotak yang dirender; yang tampil 6 (ponsel), 8 (tablet), 10 (desktop) */
const SHEET_CELLS = 10;

export function BlogHeader({
  label,
  title,
  titleJp,
  countLabel,
  description,
}: {
  label: string;
  title: string;
  titleJp: string;
  /** Jumlah artikel yang sudah diformat, mis. "4 articles" */
  countLabel: string;
  description: string;
}) {
  // Array.from supaya huruf Jepang (ブログ) terhitung per karakter. Judul harus pendek (≤ 5 huruf)
  const chars = Array.from(title).slice(0, 5);
  const ref = useHeaderMotion((root) => {
    const q = gsap.utils.selector(root);
    const n = chars.length;
    const tl = gsap.timeline({ scrollTrigger: enter(root) });
    tl.from(q("[data-rule]"), { scaleX: 0, duration: 1.1, ease: "power3.inOut" }, 0)
      .from(q("[data-cell]"), { autoAlpha: 0, duration: 0.5, stagger: 0.04, ease: "power1.out" }, 0.15)
      // Huruf muncul satu per satu (ditulis); kursor (variabel --i) melompat ke kotak setelahnya
      .from(q("[data-ch]"), { autoAlpha: 0, scale: 1.3, duration: 0.2, stagger: 0.16, ease: "power2.out" }, 0.6)
      .fromTo(
        q("[data-sheet]"),
        { "--i": 0 },
        { "--i": n, duration: n * 0.16, ease: (p: number) => (p === 0 ? 0 : Math.min(1, (Math.floor(p * n) + 1) / n)) },
        0.6,
      )
      .from(q("[data-fade]"), { autoAlpha: 0, y: 14, duration: 0.9, ease: EASE, stagger: 0.1 }, 0.8);
  });

  return (
    <div ref={ref} className="relative">
      <p className={labelClass}>{label}</p>

      <h2 aria-label={title} className="mt-8 md:mt-10">
        <span
          aria-hidden
          data-sheet
          className="relative grid grid-cols-[repeat(var(--cols),minmax(0,1fr))] border-r border-primary/15 [--cols:6] [container-type:inline-size] md:[--cols:8] lg:[--cols:10]"
          style={{ "--i": chars.length } as CSSProperties}
        >
          <span data-rule className="absolute inset-x-0 top-0 h-px origin-left bg-primary/40" />
          <span data-rule className="absolute inset-x-0 bottom-0 h-px origin-right bg-primary/40" />
          {Array.from({ length: SHEET_CELLS }, (_, i) => (
            <span
              key={i}
              data-cell
              className={`relative grid aspect-square place-items-center border-l border-primary/15 ${
                i >= 8 ? "max-lg:hidden" : i >= 6 ? "max-md:hidden" : ""
              }`}
            >
              {/* Garis bantu putus-putus 田 seperti kertas latihan menulis */}
              <span className="absolute inset-x-[14%] top-1/2 border-t border-dashed border-line" />
              <span className="absolute inset-y-[14%] left-1/2 border-l border-dashed border-line" />
              {chars[i] && (
                <span
                  data-ch
                  className={`relative text-[length:calc(100cqi/var(--cols)*0.68)] leading-none ${/[a-z]/i.test(chars[i]) ? "italic" : ""}`}
                >
                  {chars[i]}
                </span>
              )}
            </span>
          ))}
          {/* Kursor di tengah kotak ke-(--i) */}
          <span
            className="pointer-events-none absolute top-[22%] h-[56%] w-[3px] -translate-x-1/2 rounded-full bg-primary motion-safe:animate-caret"
            style={{ left: "calc((var(--i) + 0.5) * 100% / var(--cols))" }}
          />
        </span>
      </h2>

      <div className="mt-6 grid gap-6 md:grid-cols-12">
        <p data-fade className="flex items-baseline gap-4 text-secondary md:col-span-5">
          <span className="font-jp text-sm tracking-[0.3em]">{titleJp}</span>
          <span className="font-sans text-xs tracking-[0.12em]">{countLabel}</span>
        </p>
        <p data-fade className="max-w-sm text-sm leading-relaxed text-secondary md:col-span-5 md:col-start-8">
          {description}
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 06 · Job Match: "Job" dan "Match" ditarik garis menuju SEA AI di tengah,      */
/* yang berdenyut seperti sonar (denyut dijeda saat section tidak terlihat).   */
/* -------------------------------------------------------------------------- */

/** Gelombang penghubung; garis kanan memakai path yang sama tapi digambar dari ujung kanan */
const LINK_PATH = "M0 20 C 33 4, 66 36, 100 20 S 166 4, 200 20";

export function JobMatchHeader({
  label,
  left,
  right,
  description,
  ai = "SEA AI",
}: {
  label: string;
  left: string;
  right: string;
  description: string;
  /** Keterangan kecil di bawah simpul tengah */
  ai?: string;
}) {
  const ref = useHeaderMotion((root) => {
    const q = gsap.utils.selector(root);
    const tl = gsap.timeline({ scrollTrigger: enter(root), defaults: { ease: EASE } });
    tl.from(q("[data-left]"), { xPercent: -40, autoAlpha: 0, duration: 1.2 }, 0)
      .from(q("[data-right]"), { xPercent: 40, autoAlpha: 0, duration: 1.2 }, 0)
      .from(q("[data-dot]"), { scale: 0, duration: 0.4, ease: "back.out(2)" }, 0)
      // Garis keluar cepat dari kedua kata dan bertemu di SEA AI
      .from(q('[data-path="l"]'), { drawSVG: "0% 0%", duration: 0.55, ease: "power2.out" }, 0.05)
      .from(q('[data-path="r"]'), { drawSVG: "100% 100%", duration: 0.55, ease: "power2.out" }, 0.05)
      .from(q("[data-node]"), { scale: 0, duration: 0.7, ease: "back.out(1.8)" }, 0.4)
      .from(q("[data-fade]"), { autoAlpha: 0, y: 14, duration: 0.9, stagger: 0.08 }, 0.5);

    // Denyut sonar berulang, hanya berjalan selama header terlihat
    const ping = gsap.timeline({ repeat: -1, repeatDelay: 0.8, paused: true });
    ping.fromTo(
      q("[data-ping]"),
      { scale: 1, autoAlpha: 0.8 },
      { scale: 2.6, autoAlpha: 0, duration: 2.2, ease: "power2.out", stagger: 0.55 },
    );
    ScrollTrigger.create({
      trigger: root,
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => (self.isActive ? ping.play() : ping.pause()),
    });
  });

  const link = (side: "l" | "r") => (
    <svg aria-hidden viewBox="0 0 200 40" preserveAspectRatio="none" className="h-8 min-w-3 flex-1 text-accent md:h-14">
      <path
        data-path={side}
        d={LINK_PATH}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );

  return (
    <div ref={ref} className="relative text-center">
      <p className={labelClass}>{label}</p>

      {/* Grid 1fr-auto-1fr menjaga simpul SEA AI tepat di tengah walau panjang kedua kata berbeda */}
      <h2
        aria-label={`${left} ${right}`}
        className={`${titleStyle} mt-8 grid grid-cols-[1fr_auto_1fr] items-center text-[clamp(2.5rem,8vw,7rem)] md:mt-10`}
      >
        <span className="flex min-w-0 items-center">
          <span data-left className="shrink-0">
            {left}
          </span>
          <span data-dot aria-hidden className="ml-2 size-2 shrink-0 rounded-full bg-primary md:ml-5 md:size-3" />
          {link("l")}
        </span>

        <span data-node aria-hidden className="relative mx-1 grid size-12 place-items-center md:mx-2 md:size-20">
          <span data-ping className="absolute inset-0 rounded-full border border-primary/40" />
          <span data-ping className="absolute inset-0 rounded-full border border-primary/40" />
          <span className="relative grid size-full place-items-center rounded-full bg-primary font-jp text-lg text-white shadow-[0_20px_40px_-20px_rgba(42,86,119,0.6)] md:text-3xl">
            海
          </span>
        </span>

        <span className="flex min-w-0 items-center">
          {link("r")}
          <span data-dot aria-hidden className="mr-2 size-2 shrink-0 rounded-full bg-primary md:mr-5 md:size-3" />
          <span data-right className="shrink-0">
            {right}
          </span>
        </span>
      </h2>

      <p data-fade className="mt-4 font-sans text-[10px] font-medium uppercase tracking-[0.3em] text-secondary">
        {ai}
      </p>
      <p data-fade className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-secondary">
        {description}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 04 · Ekosistem: judul mengapung di permukaan laut. Huruf naik dari bawah     */
/* garis air, pantulannya bergerak cermin, kanji produk mengapung (pelampung). */
/* -------------------------------------------------------------------------- */

/** Garis air: gelombang landai, direntang selebar kontainer */
const WATERLINE = "M0 7 Q 25 1 50 7" + Array.from({ length: 11 }, (_, i) => ` T ${100 + i * 50} 7`).join("");

/** Gaya h2 situs (Instrument Serif 400, tracking -0.015em) untuk elemen yang bukan h2 */
const displayStyle = "font-normal leading-[0.95] tracking-[-0.015em] [font-family:var(--font-display),var(--font-jp)]";

const ecoSize = "text-[clamp(3rem,9vw,7rem)]";

export function EcosystemHeader({
  label,
  title,
  count,
  description,
  satellites,
}: {
  label: string;
  title: string;
  count: number;
  description: string;
  /** Kanji tiap produk, tampil sebagai pelampung */
  satellites: string[];
}) {
  const ref = useHeaderMotion((root) => {
    const q = gsap.utils.selector(root);
    const tl = gsap.timeline({ scrollTrigger: enter(root) });
    tl.from(q("[data-water]"), { drawSVG: "0% 0%", duration: 1.4, ease: "power2.inOut" }, 0)
      .from(q("[data-fade]"), { autoAlpha: 0, y: 16, duration: 1, ease: EASE, stagger: 0.1 }, 0.7)
      .from(q("[data-buoy]"), { y: -36, autoAlpha: 0, duration: 1.1, stagger: 0.1, ease: "back.out(2.2)" }, 0.75);
    // Huruf naik dari bawah garis air. Pantulan memakai tween yang sama: pembungkusnya dibalik
    // (scale-y -1), jadi gerakannya otomatis menjadi cermin.
    q("[data-surface]").forEach((el) =>
      splitReveal(
        el,
        "chars",
        (chars) =>
          gsap.from(chars, { yPercent: 110, duration: 1.3, delay: 0.3, ease: EASE, stagger: 0.04, scrollTrigger: enter(root) }),
        false,
      ),
    );
    // Riak tipis mengikuti scroll: pantulan bergeser, pelampung terayun
    const scrub = { trigger: root, start: "top bottom", end: "bottom top", scrub: 1.2 };
    gsap.fromTo(q("[data-ripple]"), { xPercent: -1.2, skewX: -5 }, { xPercent: 1.2, skewX: 5, ease: "none", scrollTrigger: scrub });
    gsap.to(q("[data-bob]"), {
      keyframes: { y: [0, -7, 3, -5, 0], rotation: [0, -6, 4, -3, 0] },
      ease: "none",
      stagger: 0.15,
      scrollTrigger: scrub,
    });
  });

  const countEl = (
    <span data-surface aria-hidden className="mt-[0.3em] text-lg text-secondary md:text-2xl">
      ({pad(count)})
    </span>
  );

  return (
    <div ref={ref} className="relative">
      <p className={labelClass}>{label}</p>

      <div className="mt-8 grid sm:grid-cols-[auto_1fr] md:mt-10">
        {/* Di atas permukaan. overflow-hidden = garis air memotong huruf yang masih "tenggelam" */}
        <div className={`${ecoSize} overflow-hidden pt-[0.18em]`}>
          <div className="flex items-start gap-[0.12em]">
            <h2 data-surface className={titleStyle}>
              {title}
            </h2>
            {countEl}
          </div>
        </div>

        {/* Pelampung: kanji tiap produk mengapung tepat di garis air */}
        <div aria-hidden className="relative z-[2] hidden items-end justify-evenly sm:flex">
          {satellites.map((kanji, i) => (
            <span key={kanji + i} data-buoy className="translate-y-1/2">
              <span
                data-bob
                className="grid size-11 place-items-center rounded-full bg-white font-jp text-lg text-primary shadow-[0_12px_30px_-16px_rgba(42,86,119,0.5)] ring-1 ring-line md:size-12"
              >
                {kanji}
              </span>
            </span>
          ))}
        </div>

        {/* Garis air (tinggi efektif 0 lewat margin negatif, jadi tepat di batas judul & pantulan) */}
        <svg
          aria-hidden
          viewBox="0 0 600 14"
          preserveAspectRatio="none"
          className="relative z-[1] -my-[7px] h-[14px] w-full overflow-visible text-primary/45 sm:col-span-2"
        >
          <path data-water d={WATERLINE} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </svg>

        {/* Pantulan: salinan judul yang dibalik, memudar dan bergaris seperti riak air */}
        <div
          aria-hidden
          className={`${ecoSize} -scale-y-100 overflow-hidden pt-[0.18em] text-primary [mask-composite:intersect] [mask-image:linear-gradient(to_top,rgb(0_0_0/0.5),transparent_80%),repeating-linear-gradient(to_top,#000_0_3px,transparent_3px_5px)]`}
        >
          <div data-ripple className="flex items-start gap-[0.12em]">
            <p data-surface className={displayStyle}>
              {title}
            </p>
            <span data-surface className="mt-[0.3em] text-lg text-secondary md:text-2xl">
              ({pad(count)})
            </span>
          </div>
        </div>

        <p data-fade className="mt-6 max-w-md text-sm leading-relaxed text-secondary sm:mt-8 sm:pl-10 lg:pl-16">
          {description}
        </p>
      </div>
    </div>
  );
}
