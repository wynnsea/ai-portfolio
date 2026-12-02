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

import { useRef, type ReactNode } from "react";
import { gsap, SplitText, useGSAP, EASE, MOTION_OK } from "@/lib/gsap";

const pad = (n: number) => String(n).padStart(2, "0");

const labelClass = "text-xs uppercase tracking-[0.25em] text-secondary";
const titleClass = "text-[clamp(3rem,9vw,7rem)] font-light leading-[0.95] tracking-[-0.05em]";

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
/* 02 · Tentang Saya: judul dua baris yang bertangga + teks Jepang vertikal     */
/* -------------------------------------------------------------------------- */

export function AboutHeader({ label, title, titleJp }: { label: string; title: string; titleJp: string }) {
  const [first, ...rest] = title.split(" ");
  const ref = useHeaderMotion((root) => {
    const q = gsap.utils.selector(root);
    gsap.from(q("[data-tick]"), { scaleX: 0, duration: 1.2, ease: EASE, scrollTrigger: enter(root) });
    splitReveal(q("h2")[0], "chars", (chars) =>
      gsap.from(chars, { yPercent: 110, duration: 1.3, ease: EASE, stagger: 0.035, scrollTrigger: enter(root) }),
    );
    gsap.from(q("[data-jp]"), {
      clipPath: "inset(0% 0% 100% 0%)",
      duration: 1.6,
      delay: 0.4,
      ease: "power3.inOut",
      scrollTrigger: enter(root),
    });
    gsap.from(q("[data-rule]"), { scaleX: 0, duration: 1.6, delay: 0.2, ease: "power3.inOut", scrollTrigger: enter(root) });
  });

  return (
    <div ref={ref} className="relative">
      <div className="flex items-center gap-4">
        <span data-tick aria-hidden className="h-px w-12 origin-left bg-primary" />
        <p className={labelClass}>{label}</p>
      </div>
      <div className="mt-8 flex items-end justify-between gap-6">
        <h2 className={`${titleClass} text-[clamp(3.2rem,10vw,8rem)]`}>
          <span className="block">{first}</span>
          <span className="block pl-[14vw] md:pl-[22%]">{rest.join(" ")}</span>
        </h2>
        <p
          data-jp
          className="mb-2 shrink-0 font-jp text-base tracking-[0.5em] text-secondary [writing-mode:vertical-rl] md:text-lg"
        >
          {titleJp}
        </p>
      </div>
      <div data-rule aria-hidden className="mt-10 h-px origin-left bg-line" />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 03 · Proyek: angka raksasa bergaris tepi yang hanyut, judul geser ke kanan   */
/* -------------------------------------------------------------------------- */

export function ProjectsHeader({
  number,
  label,
  title,
  count,
  description,
}: {
  number: string;
  label: string;
  title: string;
  count: number;
  description: string;
}) {
  const ref = useHeaderMotion((root) => {
    const q = gsap.utils.selector(root);
    // Angka bergeser pelan mengikuti scroll (scrub), bukan animasi sekali jalan
    gsap.fromTo(
      q("[data-num]"),
      { xPercent: -8, yPercent: 10 },
      { xPercent: 6, yPercent: -10, ease: "none", scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: 1 } },
    );
    gsap.from(q("[data-title]"), {
      clipPath: "inset(0% 100% 0% 0%)",
      duration: 1.5,
      ease: "power4.inOut",
      scrollTrigger: enter(root),
    });
    gsap.from(q("[data-rule]"), { scaleX: 0, duration: 1.4, delay: 0.3, ease: "power3.inOut", scrollTrigger: enter(root) });
    splitReveal(q("[data-desc]")[0], "lines", (lines) =>
      gsap.from(lines, { yPercent: 100, duration: 1.1, delay: 0.5, ease: EASE, stagger: 0.08, scrollTrigger: enter(root) }),
    );
  });

  return (
    <div ref={ref} className="relative">
      <span
        data-num
        aria-hidden
        className="text-outline pointer-events-none absolute -left-3 -top-16 select-none font-sans text-[clamp(9rem,30vw,24rem)] font-extralight leading-none tracking-[-0.06em] md:-top-28"
      >
        {number}
      </span>

      <div className="relative grid gap-6 md:grid-cols-12">
        <div className="md:col-span-8 md:col-start-5">
          <p className={labelClass}>{label}</p>
          <h2 data-title className={`${titleClass} mt-4`}>
            {title}
            <sup className="ml-2 align-top text-lg font-normal tracking-normal text-secondary md:text-2xl">({pad(count)})</sup>
          </h2>
        </div>
        <div className="md:col-span-8 md:col-start-5">
          <div data-rule aria-hidden className="h-px origin-left bg-primary/60" />
          <p data-desc className="mt-6 max-w-md text-sm leading-relaxed text-secondary">
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 04 · Kredensial: segel bundar berputar di tengah, judul rata tengah          */
/* -------------------------------------------------------------------------- */

export function CertificationsHeader({
  label,
  title,
  count,
  description,
  ring,
  unit,
}: {
  label: string;
  title: string;
  count: number;
  description: string;
  /** Teks yang melingkar di segel */
  ring: string;
  /** Satuan di bawah angka segel, mis. "sertifikat" */
  unit: string;
}) {
  const ref = useHeaderMotion((root) => {
    const q = gsap.utils.selector(root);
    // Cincin teks berputar mengikuti scroll
    gsap.to(q("[data-ring]"), {
      rotation: 200,
      ease: "none",
      scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: 1 },
    });
    gsap.from(q("[data-seal]"), { scale: 0.6, autoAlpha: 0, duration: 1.4, ease: "back.out(1.6)", scrollTrigger: enter(root) });
    const labelEl = q("[data-label]")[0];
    if (labelEl) {
      gsap.from(labelEl, {
        duration: 1.4,
        delay: 0.3,
        scrambleText: { text: labelEl.textContent ?? "", chars: "資格証明01", speed: 0.5 },
        scrollTrigger: enter(root),
      });
    }
    splitReveal(q("h2")[0], "chars", (chars) =>
      gsap.from(chars, {
        autoAlpha: 0,
        filter: "blur(10px)",
        yPercent: 30,
        duration: 1.2,
        delay: 0.4,
        ease: EASE,
        stagger: { each: 0.04, from: "center" },
        scrollTrigger: enter(root),
      }),
      false,
    );
    gsap.from(q("[data-desc], [data-drop]"), {
      autoAlpha: 0,
      y: 20,
      duration: 1,
      delay: 0.8,
      stagger: 0.15,
      ease: EASE,
      scrollTrigger: enter(root),
    });
  });

  return (
    <div ref={ref} className="relative flex flex-col items-center text-center">
      <div data-seal className="relative size-36 md:size-44">
        <svg data-ring aria-hidden viewBox="0 0 200 200" className="absolute inset-0 size-full text-secondary">
          <defs>
            <path id="cert-ring-path" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
          </defs>
          <text className="fill-current text-[12px] uppercase tracking-[0.2em]">
            <textPath href="#cert-ring-path" textLength="486" lengthAdjust="spacing">
              {ring}
            </textPath>
          </text>
        </svg>
        <div className="absolute inset-[24%] flex flex-col items-center justify-center rounded-full bg-white ring-1 ring-line">
          <span className="text-3xl leading-none text-primary md:text-4xl">{pad(count)}</span>
          <span className="mt-1 text-[10px] uppercase tracking-[0.2em] text-secondary">{unit}</span>
        </div>
      </div>

      <p data-label className={`${labelClass} mt-10`}>
        {label}
      </p>
      <h2 className={`${titleClass} mt-4`}>{title}</h2>
      <p data-desc className="mt-6 max-w-md text-sm leading-relaxed text-secondary">
        {description}
      </p>
      <span data-drop aria-hidden className="mt-10 h-14 w-px bg-linear-to-b from-primary/60 to-transparent" />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 05 · Kegiatan: huruf naik-turun seperti ombak lalu rata saat discroll        */
/* -------------------------------------------------------------------------- */

export function ActivitiesHeader({
  label,
  title,
  count,
  description,
  unit,
}: {
  label: string;
  title: string;
  count: number;
  description: string;
  unit: string;
}) {
  const ref = useHeaderMotion((root) => {
    const q = gsap.utils.selector(root);
    splitReveal(q("[data-wave]")[0], "chars", (chars) =>
      // Huruf mulai dari posisi bergelombang dan pelan-pelan sejajar mengikuti scroll
      gsap.from(chars, {
        yPercent: (i) => Math.sin(i * 1.1) * 45,
        rotation: (i) => Math.cos(i * 1.3) * 6,
        ease: "none",
        scrollTrigger: { trigger: root, start: "top 95%", end: "top 35%", scrub: 1 },
      }),
      false,
    );
    gsap.from(q("[data-vline]"), { scaleY: 0, duration: 1.3, ease: "power3.inOut", scrollTrigger: enter(root) });
    gsap.from(q("[data-fade]"), { autoAlpha: 0, x: -20, duration: 1, delay: 0.3, stagger: 0.12, ease: EASE, scrollTrigger: enter(root) });
  });

  return (
    <div ref={ref} className="relative">
      <div className="flex flex-col gap-10 md:flex-row-reverse md:items-end md:justify-between">
        <div className="md:text-right">
          <p className={labelClass}>{label}</p>
          <h2 data-wave className={`${titleClass} mt-4 text-[clamp(3.2rem,10vw,8rem)]`}>
            {title}
          </h2>
        </div>
        <div className="flex max-w-sm gap-5">
          <span data-vline aria-hidden className="w-px shrink-0 origin-top bg-primary/60" />
          <div>
            <p data-fade className="text-4xl leading-none text-primary">
              {pad(count)}
              <span className="ml-2 align-middle text-xs uppercase tracking-[0.2em] text-secondary">{unit}</span>
            </p>
            <p data-fade className="mt-4 text-sm leading-relaxed text-secondary">
              {description}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 06 · Blog: kepala koran (masthead) dengan judul miring besar                 */
/* -------------------------------------------------------------------------- */

export function BlogHeader({
  label,
  title,
  titleJp,
  count,
  description,
  unit,
}: {
  label: string;
  title: string;
  titleJp: string;
  count: number;
  description: string;
  unit: string;
}) {
  const ref = useHeaderMotion((root) => {
    const q = gsap.utils.selector(root);
    gsap.from(q("[data-rule]"), { scaleX: 0, duration: 1.4, ease: "power3.inOut", stagger: 0.15, scrollTrigger: enter(root) });
    gsap.from(q("[data-meta]"), { autoAlpha: 0, y: 8, duration: 0.9, delay: 0.3, stagger: 0.1, ease: EASE, scrollTrigger: enter(root) });
    splitReveal(q("h2")[0], "chars", (chars) =>
      gsap.from(chars, {
        rotationX: -100,
        yPercent: 40,
        transformOrigin: "50% 100%",
        transformPerspective: 600,
        duration: 1.4,
        delay: 0.2,
        ease: EASE,
        stagger: 0.08,
        scrollTrigger: enter(root),
      }),
      false,
    );
    splitReveal(q("[data-desc]")[0], "lines", (lines) =>
      gsap.from(lines, { yPercent: 100, duration: 1, delay: 0.6, ease: EASE, stagger: 0.08, scrollTrigger: enter(root) }),
    );
  });

  return (
    <div ref={ref} className="relative">
      <div data-rule aria-hidden className="h-px origin-center bg-primary" />
      <div className="flex items-center justify-between gap-4 py-3 text-[11px] uppercase tracking-[0.25em] text-secondary">
        <span data-meta>{label}</span>
        <span data-meta className="hidden font-jp normal-case tracking-[0.4em] sm:inline">
          {titleJp}
        </span>
        <span data-meta>
          {pad(count)} {unit}
        </span>
      </div>
      <div data-rule aria-hidden className="h-px origin-center bg-line" />

      <div className="mt-8 grid gap-8 md:grid-cols-12 md:items-end">
        <h2 className="text-[clamp(5rem,17vw,14rem)] italic leading-[0.8] md:col-span-7">{title}</h2>
        <p data-desc className="max-w-sm text-sm leading-relaxed text-secondary md:col-span-5 md:justify-self-end">
          {description}
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 07 · Job Match: dua kata yang disambung garis gelombang                      */
/* -------------------------------------------------------------------------- */

export function JobMatchHeader({
  label,
  badge,
  left,
  right,
  description,
}: {
  label: string;
  badge?: ReactNode;
  left: string;
  right: string;
  description: string;
}) {
  const ref = useHeaderMotion((root) => {
    const q = gsap.utils.selector(root);
    const tl = gsap.timeline({ scrollTrigger: enter(root), defaults: { ease: EASE } });
    tl.from(q("[data-left]"), { xPercent: -40, autoAlpha: 0, duration: 1.3 }, 0)
      .from(q("[data-right]"), { xPercent: 40, autoAlpha: 0, duration: 1.3 }, 0)
      .from(q("[data-path]"), { drawSVG: "50% 50%", duration: 1.6, ease: "power3.inOut" }, 0.3)
      .from(q("[data-dot]"), { scale: 0, transformOrigin: "50% 50%", duration: 0.8, stagger: 0.15, ease: "back.out(2)" }, 1.2)
      .from(q("[data-desc]"), { autoAlpha: 0, y: 16, duration: 1 }, 1);
  });

  return (
    <div ref={ref} className="relative">
      <p className={`${labelClass} flex items-center gap-4`}>
        {label} {badge}
      </p>
      <h2 className={`${titleClass} mt-6 flex flex-col md:flex-row md:items-center md:gap-6`}>
        <span data-left className="block">
          {left}
        </span>
        <svg
          aria-hidden
          viewBox="0 0 400 60"
          preserveAspectRatio="none"
          className="my-3 h-10 w-2/3 shrink text-accent md:my-0 md:h-16 md:w-auto md:flex-1"
        >
          <path
            data-path
            d="M8 30 C 58 4, 108 56, 158 30 S 258 4, 308 30 S 368 50, 392 30"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          <circle data-dot cx="8" cy="30" r="5" className="fill-primary" />
          <circle data-dot cx="392" cy="30" r="5" className="fill-primary" />
        </svg>
        <span data-right className="block self-end md:self-auto">
          {right}
        </span>
      </h2>
      <p data-desc className="mt-6 max-w-sm text-sm leading-relaxed text-secondary md:ml-auto md:text-right">
        {description}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 08 · Ekosistem: orbit produk mengelilingi pelabuhan utama                    */
/* -------------------------------------------------------------------------- */

export function EcosystemHeader({
  label,
  title,
  count,
  description,
  center,
  satellites,
}: {
  label: string;
  title: string;
  count: number;
  description: string;
  /** Kanji di pusat orbit */
  center: string;
  /** Kanji produk yang mengorbit */
  satellites: string[];
}) {
  const ref = useHeaderMotion((root) => {
    const q = gsap.utils.selector(root);
    const scrub = { trigger: root, start: "top bottom", end: "bottom top", scrub: 1.2 };
    // Orbit berputar ikut scroll, kanji di tiap titik diputar balik supaya tetap tegak
    gsap.to(q("[data-orbit]"), { rotation: 140, ease: "none", scrollTrigger: scrub });
    gsap.to(q("[data-node]"), { rotation: -140, ease: "none", scrollTrigger: scrub });
    gsap.from(q("[data-ringline]"), { scale: 0.4, autoAlpha: 0, duration: 1.4, stagger: 0.15, ease: EASE, scrollTrigger: enter(root) });
    gsap.from(q("[data-node], [data-core]"), {
      scale: 0,
      duration: 1,
      delay: 0.4,
      stagger: 0.1,
      ease: "back.out(1.8)",
      scrollTrigger: enter(root),
    });
    splitReveal(q("h2")[0], "words", (words) =>
      gsap.from(words, { yPercent: 110, duration: 1.3, ease: EASE, scrollTrigger: enter(root) }),
    );
    gsap.from(q("[data-fade]"), { autoAlpha: 0, y: 16, duration: 1, delay: 0.3, stagger: 0.12, ease: EASE, scrollTrigger: enter(root) });
  });

  return (
    <div ref={ref} className="relative grid items-center gap-12 border-b border-line pb-12 md:grid-cols-12">
      <div className="md:col-span-7">
        <p data-fade className={labelClass}>
          {label}
        </p>
        <h2 className={`${titleClass} mt-4`}>
          {title}
          <sup className="ml-2 align-top text-lg font-normal tracking-normal text-secondary md:text-2xl">({pad(count)})</sup>
        </h2>
        <p data-fade className="mt-6 max-w-md text-sm leading-relaxed text-secondary">
          {description}
        </p>
      </div>

      <div aria-hidden className="flex justify-center md:col-span-5 md:justify-end">
        <div className="relative size-56 md:size-64 lg:size-72">
          <div data-ringline className="absolute inset-0 rounded-full border border-line" />
          <div data-ringline className="absolute inset-[20%] rounded-full border border-dashed border-primary/25" />
          <div
            data-core
            className="absolute inset-[38%] grid place-items-center rounded-full bg-primary font-jp text-2xl text-white shadow-[0_20px_40px_-20px_rgba(42,86,119,0.6)]"
          >
            {center}
          </div>
          <div data-orbit className="absolute inset-0">
            {satellites.map((kanji, i) => {
              const angle = (i / satellites.length) * Math.PI * 2 - Math.PI / 2;
              return (
                <span
                  key={kanji + i}
                  data-node
                  className="absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white font-jp text-lg text-primary shadow-[0_12px_30px_-16px_rgba(42,86,119,0.5)] ring-1 ring-line md:size-12"
                  style={{ left: `${50 + 50 * Math.cos(angle)}%`, top: `${50 + 50 * Math.sin(angle)}%` }}
                >
                  {kanji}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
