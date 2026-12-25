"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useReduced } from "@/components/motion/use-reduced";
import { useLenis } from "lenis/react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import type { Project } from "@/lib/projects";
import { ProjectCover } from "@/components/projects/project-cover";
import { HorizontalProjectCard, ProjectStageChip } from "@/components/projects/project-card";
import { useI18n } from "@/components/providers/i18n-provider";
import { Caustics } from "@/components/ocean/sea-fx";
import { fmt } from "@/lib/i18n/format";

/** Jarak scroll untuk tiap pergantian proyek, relatif terhadap tinggi layar */
const STEP = 0.85;

type Chapter = "profesional" | "personal";

function ChapterChip({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-300 ${
        active ? "bg-primary text-white" : "bg-tertiary text-secondary hover:text-primary"
      }`}
    >
      {label}
    </button>
  );
}

export function ProjectsPinned({ professional, personal }: { professional: Project[]; personal: Project[] }) {
  const lenis = useLenis();
  const { t: dict, href } = useI18n();
  const t = dict.projects;
  const prefersReducedMotion = useReduced();
  const pinRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const [active, setActive] = useState(0);

  const projects = [...professional, ...personal];
  const total = projects.length;
  const activeChapter: Chapter = active < professional.length ? "profesional" : "personal";

  useGSAP(
    () => {
      const pin = pinRef.current;
      if (!pin || prefersReducedMotion || total < 2) return;

      const q = gsap.utils.selector(pin);
      const covers = q<HTMLElement>("[data-cover]");
      const inners = q<HTMLElement>("[data-cover-inner]");
      const details = q<HTMLElement>("[data-detail]");
      const steps = total - 1;

      // Keadaan awal: hanya proyek pertama yang terlihat
      gsap.set(covers.slice(1), { clipPath: "circle(0% at 50% 100%)" });
      gsap.set(details.slice(1), { autoAlpha: 0, y: 40 });

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: pin,
          start: "top top",
          end: () => `+=${window.innerHeight * STEP * steps}`,
          pin: true,
          scrub: 0.8,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const next = Math.min(steps, Math.round(self.progress * steps));
            setActive((prev) => (prev === next ? prev : next));
          },
        },
      });

      // Garis indikator terisi warna sepanjang seluruh jarak pin
      tl.fromTo(q("[data-fill]"), { scaleY: 0 }, { scaleY: 1, duration: steps }, 0);
      tl.fromTo(q("[data-kanji]"), { yPercent: 0 }, { yPercent: -14, duration: steps }, 0);

      // Tiap pergantian: cover baru terbuka sebagai riak lingkaran dari bawah jendela, teks lama keluar lalu teks baru masuk
      for (let i = 0; i < steps; i++) {
        tl.to(covers[i + 1], { clipPath: "circle(125% at 50% 100%)", duration: 1, ease: "power2.inOut" }, i)
          .fromTo(inners[i + 1], { scale: 1.15 }, { scale: 1, duration: 1, ease: "power2.out" }, i)
          .to(inners[i], { yPercent: -8, duration: 1, ease: "power1.in" }, i)
          .to(details[i], { autoAlpha: 0, y: -40, duration: 0.4, ease: "power2.in" }, i)
          .to(details[i + 1], { autoAlpha: 1, y: 0, duration: 0.4, ease: "power2.out" }, i + 0.55);
      }

      triggerRef.current = tl.scrollTrigger ?? null;
      return () => {
        triggerRef.current = null;
      };
    },
    { scope: pinRef, dependencies: [total, prefersReducedMotion], revertOnUpdate: true },
  );

  const scrollToProject = (index: number) => {
    const st = triggerRef.current;
    if (!st || total < 2) return;
    const targetY = st.start + (index / (total - 1)) * (st.end - st.start);
    if (lenis) lenis.scrollTo(targetY, { duration: 1.2 });
    else window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  const chips = (
    <div className="flex flex-wrap items-center gap-2">
      <ChapterChip
        active={activeChapter === "profesional"}
        label={`03.1 ${t.scope.Profesional} (${professional.length})`}
        onClick={() => scrollToProject(0)}
      />
      <ChapterChip
        active={activeChapter === "personal"}
        label={`03.2 ${t.scope.Personal} (${personal.length})`}
        onClick={() => scrollToProject(professional.length)}
      />
    </div>
  );

  // Tanpa animasi (reduce motion) atau cuma satu proyek: tampilkan sebagai daftar biasa
  if (prefersReducedMotion || total < 2) {
    return (
      <div className="relative mx-auto mt-12 max-w-7xl px-6 lg:pl-24">
        <div className="grid gap-12 md:grid-cols-2">
          {projects.map((project, i) => (
            <HorizontalProjectCard key={project.slug} project={project} index={i} featured={i < professional.length} cardClass="w-full" />
          ))}
        </div>
      </div>
    );
  }

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="relative mt-10 md:mt-14">
      {/* Panel ini ditahan (pin) oleh GSAP; jarak scroll selama pin diubah jadi progres pergantian proyek */}
      <div ref={pinRef} className="relative flex h-[100svh] flex-col overflow-hidden pb-8 pt-20 md:pb-10 md:pt-24">
        {/* Kanji 作品 ("karya") di latar belakang, naik perlahan selama pin */}
        <div
          data-kanji
          aria-hidden
          className="text-outline pointer-events-none absolute -left-[4vw] top-[12%] select-none font-jp text-[38vw] leading-none"
        >
          作品
        </div>

        <div className="relative mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col px-6 lg:pl-24">
          <div className="flex items-center justify-between gap-4">
            {chips}
            <p className="hidden text-xs uppercase tracking-[0.2em] text-secondary sm:block">{t.scrollHint}</p>
          </div>

          <div className="mt-6 grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_auto] gap-5 md:mt-10 md:gap-10">
            <div className="grid min-h-0 content-center gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center lg:gap-14">
              {/* Jendela kapal selam: bingkai kaca tebal; tumpukan cover di dalamnya */}
              <div className="rounded-[2.25rem] bg-gradient-to-b from-foam/25 via-foam/[0.07] to-foam/[0.03] p-2 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.75),0_0_60px_-20px_rgba(167,216,242,0.35)] md:rounded-[3rem] md:p-3">
              <div className="relative h-[36svh] w-full overflow-hidden rounded-[1.75rem] md:h-[44svh] md:rounded-[2.35rem] lg:h-[58svh]">
                {projects.map((project, i) => (
                  <Link
                    key={project.slug}
                    href={href(`/projects/${project.slug}`)}
                    // Isinya diambil lebih dulu, jadi halamannya sudah siap saat ombaknya lewat (wave-ride.ts)
                    prefetch
                    data-cover
                    inert={i !== active}
                    aria-label={fmt(t.viewProjectAria, { title: project.title })}
                    className="group absolute inset-0 block overflow-hidden"
                  >
                    <div data-cover-inner className="absolute inset-0">
                      <div className="h-full w-full transition-transform duration-[1200ms] ease-expo group-hover:scale-[1.04]">
                        <ProjectCover
                          project={project}
                          index={i}
                          className="h-full w-full"
                          // Cover mengisi tinggi jendela (58svh), jadi lebar yang dibutuhkan mengikuti tinggi layar
                          sizes="(min-width: 1024px) max(640px, 84vh), 90vw"
                          grayscale={false}
                        />
                      </div>
                    </div>
                    <span className="pointer-events-none absolute left-1/2 top-1/2 grid size-20 -translate-x-1/2 -translate-y-1/2 scale-0 place-items-center rounded-full bg-white text-xs font-medium uppercase tracking-[0.2em] text-primary transition-transform duration-500 ease-expo group-hover:scale-100 md:size-24">
                      {dict.common.view}
                    </span>
                  </Link>
                ))}
                <Caustics className="z-10 opacity-40" />
                <span aria-hidden className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] shadow-[inset_0_0_60px_rgba(3,15,26,0.65)]" />
              </div>
              </div>

              {/* Detail proyek ditumpuk di sel grid yang sama, tingginya mengikuti yang paling panjang */}
              <div className="sea-glass grid rounded-[1.75rem] p-5 md:rounded-[2rem] md:p-7">
                {projects.map((project, i) => {
                  const isPro = i < professional.length;
                  return (
                    <div key={project.slug} data-detail inert={i !== active} className="[grid-area:1/1]">
                      <p className="text-xs uppercase tracking-[0.25em] text-secondary">
                        {isPro ? `03.1 / ${t.scope.Profesional}` : `03.2 / ${t.scope.Personal}`}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-2 md:mt-5">
                        <p className="text-xs text-secondary">
                          {pad(i + 1)} · {project.category} · {project.year}
                        </p>
                        <ProjectStageChip stage={project.stage} />
                      </div>
                      <h3 className="mt-2 font-heading text-3xl font-normal leading-[1.05] tracking-tight md:mt-3 md:text-5xl">
                        <Link href={href(`/projects/${project.slug}`)} className="hover:underline hover:decoration-1 hover:underline-offset-8">
                          {project.title}
                        </Link>
                      </h3>
                      <p className="mt-2 hidden font-jp text-sm tracking-[0.2em] text-secondary md:block">{project.titleJp}</p>
                      <p className="mt-3 line-clamp-3 max-w-md text-sm leading-relaxed text-secondary md:mt-5">{project.summary}</p>
                      {project.stack.length > 0 && (
                        <ul className="mt-4 hidden flex-wrap gap-1.5 md:flex">
                          {project.stack.slice(0, 4).map((item) => (
                            <li key={item} className="rounded-full bg-tertiary px-2.5 py-0.5 text-[11px] text-primary">
                              {item}
                            </li>
                          ))}
                        </ul>
                      )}
                      <Link
                        href={href(`/projects/${project.slug}`)}
                        className="group mt-5 inline-flex items-center gap-2 border-b border-primary pb-0.5 text-sm font-medium md:mt-7"
                      >
                        {t.viewProject}
                        <span aria-hidden className="transition-transform duration-500 ease-expo group-hover:translate-x-1">
                          →
                        </span>
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Garis indikator seperti scrollbar: terisi warna mengikuti progres scroll selama pin */}
            {/* pb memberi ruang untuk tombol chat lumba-lumba di pojok kanan bawah */}
            <div className="flex min-h-0 flex-col items-center gap-3 pb-16 pt-1 md:pb-20">
              <span className="text-xs tabular-nums tracking-[0.15em] text-primary">{pad(active + 1)}</span>
              <div className="relative w-[2px] flex-1 rounded-full bg-gradient-to-b from-foam/30 to-foam/5">
                <div data-fill className="absolute inset-0 origin-top scale-y-0 rounded-full bg-gradient-to-b from-accent/40 to-accent shadow-[0_0_12px_rgba(167,216,242,0.8)]" />
                {projects.map((project, i) => (
                  <button
                    key={project.slug}
                    type="button"
                    onClick={() => scrollToProject(i)}
                    aria-label={fmt(t.goTo, { n: i + 1, title: project.title })}
                    className="absolute left-1/2 grid size-5 -translate-x-1/2 -translate-y-1/2 place-items-center"
                    style={{ top: `${(i / (total - 1)) * 100}%` }}
                  >
                    <span
                      className={`block size-2 rounded-full ring-1 transition-colors duration-300 ${
                        i <= active ? "bg-primary ring-primary" : "bg-white ring-line"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <span className="text-xs tabular-nums tracking-[0.15em] text-secondary">{pad(total)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
