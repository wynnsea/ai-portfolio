"use client";

/*
 * Hero homepage: judul serif di tengah, potret tanpa latar dengan cincin kartu kaca yang mengorbit kepala,
 * dua kartu samping yang disambung garis lengkung, lencana teks berputar, dan catatan kecil di pojok bawah.
 * Semua gerak memakai GSAP dan hanya jalan bila pengguna tidak meminta reduce motion.
 */

import { useEffect, useRef } from "react";
import Image from "next/image";
import { useLenis } from "lenis/react";
import { Database, Globe, Smartphone, Sparkles, Workflow, type LucideIcon } from "lucide-react";
import { site } from "@/lib/site";
import type { SiteSettings } from "@/lib/public-api";
import { useIntro } from "@/components/providers/intro-provider";
import { gsap, ScrollTrigger, useGSAP, MOTION_OK } from "@/lib/gsap";
import { useI18n } from "@/components/providers/i18n-provider";
import { fmt } from "@/lib/i18n/format";
import type { Dictionary } from "@/lib/i18n";

type Cover = { src: string; title: string };

type RingItem =
  | { kind: "skill"; icon: LucideIcon; title: string; sub: string; tone: string }
  | { kind: "image"; cover: Cover };

const skillStyles: { key: keyof Dictionary["hero"]["skills"]; icon: LucideIcon; tone: string }[] = [
  { key: "llm", icon: Sparkles, tone: "bg-accent/45 text-primary" },
  { key: "rag", icon: Database, tone: "bg-primary text-white" },
  { key: "web", icon: Globe, tone: "bg-tertiary text-primary" },
  { key: "mobile", icon: Smartphone, tone: "bg-secondary text-white" },
  { key: "agent", icon: Workflow, tone: "bg-accent/45 text-primary" },
];

/** Gabungkan kartu skill dan foto proyek secara berselang supaya cincinnya tidak monoton */
function buildRing(covers: Cover[], t: Dictionary["hero"]): RingItem[] {
  const skills = skillStyles.map(({ key, icon, tone }) => ({ kind: "skill" as const, icon, tone, ...t.skills[key] }));
  const images = covers.slice(0, 3).map((cover) => ({ kind: "image" as const, cover }));
  const out: RingItem[] = [];
  skills.forEach((s, i) => {
    out.push(s);
    if (images[i]) out.push(images[i]);
  });
  return out;
}

function RingCard({ item }: { item: RingItem }) {
  if (item.kind === "image") {
    return (
      <div className="relative h-16 w-24 overflow-hidden rounded-2xl bg-tertiary shadow-[0_18px_40px_-18px_rgba(42,86,119,0.55)] ring-1 ring-white md:h-20 md:w-28">
        <Image src={item.cover.src} alt="" fill sizes="112px" unoptimized={!item.cover.src.startsWith("/")} className="object-cover" />
      </div>
    );
  }
  const Icon = item.icon;
  return (
    <div className="flex w-36 items-center gap-2.5 rounded-2xl bg-white/95 px-3 py-2.5 shadow-[0_18px_40px_-18px_rgba(42,86,119,0.55)] ring-1 ring-white md:w-44">
      <span className={`grid size-7 shrink-0 place-items-center rounded-lg md:size-8 ${item.tone}`}>
        <Icon className="size-3.5 md:size-4" strokeWidth={1.8} />
      </span>
      <span className="min-w-0 text-left">
        <span className="block truncate font-sans text-[13px] font-medium leading-tight text-primary md:text-sm">{item.title}</span>
        <span className="block truncate font-sans text-[10px] leading-tight text-secondary md:text-[11px]">{item.sub}</span>
      </span>
    </div>
  );
}

/** Bintang empat sudut kecil, aksen dekoratif */
function Star({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className}>
      <path d="M12 0 C12.8 7.5 16.5 11.2 24 12 C16.5 12.8 12.8 16.5 12 24 C11.2 16.5 7.5 12.8 0 12 C7.5 11.2 11.2 7.5 12 0 Z" fill="currentColor" />
    </svg>
  );
}

export function Hero({
  settings,
  projectCount,
  certificationCount,
  covers = [],
}: {
  settings: SiteSettings;
  projectCount: number;
  certificationCount: number;
  /** Cover proyek untuk kartu foto di cincin dan tumpukan avatar */
  covers?: Cover[];
}) {
  const { done } = useIntro();
  const lenis = useLenis();
  const rootRef = useRef<HTMLElement>(null);
  const introRef = useRef<gsap.core.Timeline | null>(null);

  const { lang, t: dict, href } = useI18n();
  const t = dict.hero;
  // Huruf Jepang lebih lebar & tidak punya gaya miring asli: ukuran judul diperkecil, tanpa italic
  const isJa = lang === "ja";
  const ring = buildRing(covers, t);
  const firstName = settings.name.split(" ")[0];
  const badgeText = `${settings.role} · ${settings.nameJp ?? "ワヤン"} · ${settings.location} · `;

  const scrollTo = (hash: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    if (lenis) lenis.scrollTo(hash, { duration: 1.4 });
    else document.querySelector(hash)?.scrollIntoView({ behavior: "smooth" });
  };

  const secondary = settings.features.chatbot
    ? { label: t.askSea, onClick: () => window.dispatchEvent(new Event("sea:open")) }
    : settings.cvUrl
      ? { label: t.downloadCv, href: settings.cvUrl }
      : { label: t.contactMe, href: "#contact" };

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const q = gsap.utils.selector(root);
      const cards = q<HTMLElement>("[data-orbit]");
      const portrait = q<HTMLElement>("[data-portrait]")[0];

      // Posisi tiap kartu di cincin elips; depth > 0 = di depan wajah, < 0 = di belakang kepala
      const state = { angle: -0.35, boost: 0, reveal: 1 };
      const place = () => {
        const w = portrait?.offsetWidth ?? 400;
        // Di layar sempit cincin dipersempit supaya kartu tidak keluar layar
        const rx = Math.min(w * 0.66, root.clientWidth / 2 - 70);
        const ry = w * 0.14;
        cards.forEach((el, i) => {
          const a = state.angle + (i / cards.length) * Math.PI * 2;
          const s = Math.sin(a);
          const c = Math.cos(a);
          const depth = (c + 1) / 2;
          gsap.set(el, {
            x: s * rx,
            y: c * ry,
            scale: (0.7 + 0.3 * depth) * (0.85 + 0.15 * state.reveal),
            rotationY: s * 38,
            rotation: -s * 5,
            transformPerspective: 900,
            opacity: (0.3 + 0.7 * depth) * state.reveal,
            zIndex: c > -0.08 ? 3 : 1,
          });
        });
      };

      const mm = gsap.matchMedia();

      // Reduce motion: cincin diam di posisi awal, semua elemen langsung terlihat
      mm.add("(prefers-reduced-motion: reduce)", () => {
        place();
      });

      mm.add(MOTION_OK, () => {
        // Keadaan awal sebelum intro selesai (dijalankan sebelum paint, jadi tidak berkedip)
        state.reveal = 0;
        place();
        // y: 0 eksplisit: setelah mount ganda (StrictMode) GSAP bisa membaca sisa transform sebagai px
        gsap.set(q("[data-line]"), { y: 0, yPercent: 110 });
        gsap.set(q("[data-fade]"), { autoAlpha: 0, y: 24 });
        gsap.set(portrait, { autoAlpha: 0, y: 60, scale: 0.96 });
        gsap.set(q("[data-side]"), { autoAlpha: 0, y: 30 });
        gsap.set(q("[data-path]"), { drawSVG: "0%" });
        gsap.set(q("[data-badge]"), { autoAlpha: 0, scale: 0.7 });

        const tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
        tl.to(q("[data-line]"), { y: 0, yPercent: 0, duration: 1.4, stagger: 0.14 }, 0.1)
          .to(q("[data-fade]"), { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.1 }, 0.5)
          .to(portrait, { autoAlpha: 1, y: 0, scale: 1, duration: 1.8 }, 0.35)
          .to(state, { reveal: 1, duration: 1.6, ease: "power3.out" }, 0.8)
          .to(q("[data-side]"), { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.12 }, 1)
          .to(q("[data-path]"), { drawSVG: "100%", duration: 1.6, ease: "power2.inOut", stagger: 0.15 }, 1.2)
          .to(q("[data-badge]"), { autoAlpha: 1, scale: 1, duration: 1.2, ease: "back.out(1.6)" }, 1.1);
        introRef.current = tl;
        if (done) tl.play();

        // Cincin berputar pelan terus; scroll menambah dorongan sesaat.
        // Hanya dihitung selama hero terlihat, supaya tidak memakan CPU saat pengunjung di section lain.
        let visible = true;
        const tick = (_t: number, dt: number) => {
          if (!visible) return;
          state.angle += (dt / 1000) * (0.22 + state.boost);
          state.boost *= 0.94;
          place();
        };
        gsap.ticker.add(tick);

        // Lencana berputar terus (dijeda saat hero tidak terlihat)
        const badgeSpin = gsap.to(q("[data-badge-ring]"), { rotation: 360, duration: 24, repeat: -1, ease: "none" });
        ScrollTrigger.create({
          trigger: root,
          start: "top bottom",
          end: "bottom top",
          onToggle: (self) => {
            visible = self.isActive;
            if (visible) badgeSpin.resume();
            else badgeSpin.pause();
          },
        });

        // Parallax saat hero digulir: teks naik dan memudar, potret turun lebih lambat
        const scrub = { trigger: root, start: "top top", end: "bottom top", scrub: 1 };
        gsap.to(q("[data-copy]"), { yPercent: -18, autoAlpha: 0.2, ease: "none", scrollTrigger: scrub });
        gsap.to(q("[data-stage]"), { yPercent: 10, ease: "none", scrollTrigger: scrub });
        gsap.to(q("[data-side-wrap]"), { yPercent: -30, ease: "none", scrollTrigger: scrub });
        ScrollTrigger.create({
          trigger: root,
          start: "top top",
          end: "bottom top",
          onUpdate: (self) => {
            state.boost = Math.min(2.5, state.boost + Math.abs(self.getVelocity()) / 6000);
          },
        });

        // Kartu samping & lencana sedikit mengikuti kursor (hanya perangkat dengan mouse)
        const pointerMm = gsap.matchMedia();
        pointerMm.add("(pointer: fine) and (min-width: 1280px)", () => {
          const floats = q<HTMLElement>("[data-float]").map((el) => ({
            depth: Number(el.dataset.float) || 1,
            x: gsap.quickTo(el, "x", { duration: 1.2, ease: "power3" }),
            y: gsap.quickTo(el, "y", { duration: 1.2, ease: "power3" }),
          }));
          const onMove = (e: PointerEvent) => {
            const dx = e.clientX / window.innerWidth - 0.5;
            const dy = e.clientY / window.innerHeight - 0.5;
            floats.forEach((f) => {
              f.x(dx * 24 * f.depth);
              f.y(dy * 18 * f.depth);
            });
          };
          window.addEventListener("pointermove", onMove);
          return () => window.removeEventListener("pointermove", onMove);
        });

        return () => {
          gsap.ticker.remove(tick);
          pointerMm.revert();
          introRef.current = null;
        };
      });

      // Ukuran potret berubah saat resize: hitung ulang posisi cincin
      const ro = new ResizeObserver(place);
      if (portrait) ro.observe(portrait);
      return () => {
        ro.disconnect();
        mm.revert();
      };
    },
    { scope: rootRef },
  );

  // Animasi masuk menunggu preloader selesai
  useEffect(() => {
    if (done) introRef.current?.play();
  }, [done]);

  return (
    <section id="home" ref={rootRef} className="relative overflow-hidden bg-white">
      {/* Cahaya lembut di belakang potret */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[34%] size-[110vw] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,var(--color-tertiary),transparent_72%)] md:size-[62vw] md:max-w-[880px]"
      />

      {/* Garis lengkung dari kartu samping menuju cincin (layar lebar, ≥1280px) */}
      <svg
        aria-hidden
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 top-0 hidden h-[100svh] min-h-[760px] w-full text-primary/25 xl:block"
      >
        <path data-path d="M190 420 C 190 610, 360 700, 470 712" fill="none" stroke="currentColor" strokeWidth="1" />
        <path data-path d="M1250 540 C 1250 690, 1100 740, 975 742" fill="none" stroke="currentColor" strokeWidth="1" />
      </svg>

      {/* Elemen samping (layar lebar, ≥1280px): kartu, lencana, dan catatan pojok */}
      <div data-side-wrap className="pointer-events-none absolute inset-x-0 top-0 hidden h-[100svh] min-h-[760px] xl:block">
        <div data-side className="absolute left-[4%] top-[25%]">
          <div data-float="1" className="pointer-events-auto w-56 -rotate-[5deg] rounded-3xl bg-white/95 p-5 shadow-[0_30px_60px_-30px_rgba(42,86,119,0.45)] ring-1 ring-line">
            <span className="grid size-9 place-items-center rounded-xl bg-primary font-jp text-base text-white">海</span>
            <p className="mt-4 font-heading text-xl leading-tight text-primary">{t.leftTitle}</p>
            <p className="mt-2 font-sans text-xs leading-relaxed text-secondary">{t.leftBody}</p>
          </div>
        </div>

        <div data-side className="absolute right-[4%] top-[40%]">
          <a
            href={href("/#projects")}
            onClick={scrollTo("#projects")}
            data-float="1.4"
            className="pointer-events-auto block w-56 rotate-[4deg] rounded-3xl bg-white/95 p-5 shadow-[0_30px_60px_-30px_rgba(42,86,119,0.45)] ring-1 ring-line transition-transform duration-500 ease-expo hover:rotate-[2deg]"
          >
            <div className="flex items-center">
              {covers.slice(0, 3).map((c, i) => (
                <span key={c.src} className={`relative size-9 overflow-hidden rounded-full ring-2 ring-white ${i ? "-ml-2.5" : ""}`}>
                  <Image src={c.src} alt="" fill sizes="36px" unoptimized={!c.src.startsWith("/")} className="object-cover" />
                </span>
              ))}
              <span className="-ml-2.5 grid size-9 place-items-center rounded-full bg-white font-sans text-sm text-primary shadow ring-2 ring-white">+</span>
            </div>
            <p className="mt-4 font-heading text-xl leading-tight text-primary">
              {fmt(t.rightTitle, { projects: projectCount, certs: certificationCount })}
            </p>
            <p className="mt-2 font-sans text-xs leading-relaxed text-secondary">{t.rightBody}</p>
          </a>
        </div>

        <div data-badge className="absolute right-[7%] top-[17%]">
          <div data-float="0.6" className="relative size-28">
            <svg data-badge-ring aria-hidden viewBox="0 0 120 120" className="absolute inset-0 size-full text-primary">
              <defs>
                <path id="hero-badge-path" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" />
              </defs>
              <text className="fill-current font-sans text-[8px] uppercase tracking-[0.1em]">
                <textPath href="#hero-badge-path" textLength="286" lengthAdjust="spacing">
                  {badgeText}
                </textPath>
              </text>
            </svg>
            <Star className="absolute left-1/2 top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 text-primary" />
          </div>
        </div>

        {settings.availability?.open && (
          <div data-side className="absolute bottom-10 left-[3%] font-sans">
            <span aria-hidden className="block h-px w-10 bg-primary/40" />
            <p className="mt-4 flex items-center gap-2 text-sm text-primary">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent" />
                <span className="relative inline-flex size-2 rounded-full bg-primary" />
              </span>
              {settings.availability.label || t.available}
            </p>
            {settings.availability.detail && <p className="mt-1 text-sm text-secondary">{settings.availability.detail}</p>}
          </div>
        )}

        <a
          data-side
          href={href("/#statement")}
          onClick={scrollTo("#statement")}
          className="pointer-events-auto absolute bottom-10 right-[9%] flex items-end gap-4 font-sans text-sm text-secondary transition-colors hover:text-primary"
        >
          <span aria-hidden className="mb-2 block h-px w-10 bg-primary/40" />
          <span>
            <Star className="mb-3 size-4 text-primary" />
            {t.scrollNote1}
            <br />
            {t.scrollNote2}
          </span>
        </a>
      </div>

      {/* Teks utama */}
      <div data-copy className="relative z-10 mx-auto flex max-w-5xl flex-col items-center px-6 pt-28 text-center md:pt-36">
        {settings.availability?.open && (
          <p
            data-fade
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-white/90 px-4 py-1.5 font-sans text-xs xl:hidden"
          >
            <span className="size-2 rounded-full bg-primary" />
            {settings.availability.label || t.available}
            {settings.availability.detail && <span className="text-secondary">· {settings.availability.detail}</span>}
          </p>
        )}

        <h1 className={`${isJa ? "text-[clamp(2.4rem,6.2vw,5.4rem)] leading-[1.15] tracking-[0.02em]" : "text-[clamp(3.1rem,8.6vw,7.5rem)] leading-[0.95]"} text-primary`}>
          <span className="block overflow-hidden pb-[0.08em]">
            <span data-line className="block">
              {t.line1}
            </span>
          </span>
          <span className="-mt-[0.08em] block overflow-hidden pb-[0.12em]">
            <span data-line className={`block ${isJa ? "" : "italic"}`}>
              {t.line2}
            </span>
          </span>
        </h1>

        <p data-fade className="mt-6 max-w-xl text-sm leading-relaxed text-secondary md:text-base">
          {fmt(t.hello, { name: firstName, role: settings.role })} {settings.description}
        </p>

        <div data-fade className="mt-8 flex flex-wrap items-center justify-center gap-3 font-sans">
          <a
            href={href("/#projects")}
            onClick={scrollTo("#projects")}
            className="group inline-flex items-center gap-2.5 rounded-full bg-primary px-6 py-3 text-sm text-white transition-opacity hover:opacity-90"
          >
            {t.viewProjects}
            <span aria-hidden className="transition-transform duration-500 ease-expo group-hover:translate-x-1">
              →
            </span>
          </a>
          {"onClick" in secondary ? (
            <button
              type="button"
              onClick={secondary.onClick}
              className="inline-flex items-center gap-2.5 rounded-full bg-white px-5 py-3 text-sm text-primary ring-1 ring-line transition-colors hover:bg-tertiary"
            >
              <span aria-hidden className="grid size-5 place-items-center rounded-full bg-primary font-jp text-[10px] text-white">
                海
              </span>
              {secondary.label}
            </button>
          ) : (
            <a
              href={secondary.href}
              {...(secondary.href.startsWith("#") ? { onClick: scrollTo(secondary.href) } : { download: true })}
              className="inline-flex items-center gap-2.5 rounded-full bg-white px-5 py-3 text-sm text-primary ring-1 ring-line transition-colors hover:bg-tertiary"
            >
              {secondary.label}
            </a>
          )}
        </div>
      </div>

      {/* Potret + cincin kartu yang mengorbit kepala */}
      <div data-stage className="relative mx-auto -mt-6 w-full max-w-[640px] md:-mt-16">
        {/* Mask elips: kepala utuh, bahu memudar ke samping & bawah supaya tidak ada tepi lurus */}
        <div
          data-portrait
          className="relative z-[2] mx-auto aspect-[1026/1414] w-[min(76vw,440px)] [mask-image:radial-gradient(ellipse_72%_88%_at_46%_36%,#000_72%,transparent_100%)]"
        >
          <Image
            src={site.heroPhoto}
            alt={fmt(t.photoAlt, { name: settings.name })}
            fill
            priority
            sizes="(min-width: 768px) 440px, 76vw"
            className="object-contain object-top"
          />
        </div>
        {/* Titik pusat cincin di leher: kartu mengorbit seperti kalung, wajah tetap bersih */}
        <div aria-hidden className="pointer-events-none absolute left-[52%] top-[57%]">
          {ring.map((item, i) => (
            <div key={i} data-orbit className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2">
              <RingCard item={item} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
