"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from "motion/react";
import { useLenis } from "lenis/react";
import type { Project } from "@/lib/projects";
import { HorizontalProjectCard } from "@/components/projects/project-card";

const personalPresets = [
  { card: "w-[80vw] sm:w-[360px] md:w-[400px]", aspect: "aspect-[4/3] w-full", rotate: "-rotate-[1.6deg]", stagger: "md:-translate-y-3" },
  { card: "w-[80vw] sm:w-[340px] md:w-[380px]", aspect: "aspect-[5/4] w-full", rotate: "rotate-[1.6deg]", stagger: "md:translate-y-4" },
  { card: "w-[80vw] sm:w-[360px] md:w-[400px]", aspect: "aspect-[4/3] w-full", rotate: "-rotate-1", stagger: "md:-translate-y-3" },
  { card: "w-[80vw] sm:w-[340px] md:w-[380px]", aspect: "aspect-[5/4] w-full", rotate: "rotate-[1.4deg]", stagger: "md:translate-y-4" },
];

type ChapterCardProps = {
  id: string;
  code: string;
  title: string;
  titleJp: string;
  kanji: string;
  count: number;
  description: string;
  className?: string;
};

function ChapterCard({ id, code, title, titleJp, kanji, count, description, className = "" }: ChapterCardProps) {
  return (
    <div id={id} className={`relative w-[72vw] shrink-0 scroll-mt-24 border-l border-line py-4 pl-6 sm:w-[270px] md:w-[290px] ${className}`}>
      <span
        aria-hidden
        className="pointer-events-none absolute -right-2 -top-4 select-none font-jp text-[7.5rem] leading-none text-primary/[0.05]"
      >
        {kanji}
      </span>
      <p className="relative text-xs uppercase tracking-[0.25em] text-secondary">
        {code} / <span className="font-jp">{titleJp}</span>
      </p>
      <h3 className="relative mt-2 text-3xl leading-none md:text-4xl">
        {title}
        <sup className="ml-1.5 align-top font-sans text-sm font-normal tracking-normal text-secondary md:text-base">
          ({String(count).padStart(2, "0")})
        </sup>
      </h3>
      <p className="relative mt-4 text-sm leading-relaxed text-secondary">{description}</p>
    </div>
  );
}

export function ProjectsHorizontal({ professional, personal }: { professional: Project[]; personal: Project[] }) {
  const lenis = useLenis();
  const prefersReducedMotion = useReducedMotion();
  const runwayRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const personalChapterRef = useRef<HTMLDivElement>(null);

  const [metrics, setMetrics] = useState({ maxShift: 0, runwayHeight: 0, personalOffset: 0 });
  const [activeChapter, setActiveChapter] = useState<"profesional" | "personal">("profesional");
  const [activeIndex, setActiveIndex] = useState(1);

  const totalProjects = professional.length + personal.length;

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;

    const measure = () => {
      const maxShift = Math.max(0, track.scrollWidth - viewport.clientWidth);
      const runwayHeight = viewport.clientHeight + maxShift;
      const leftPad = parseFloat(getComputedStyle(track).paddingLeft) || 0;
      const rawPersonal = personalChapterRef.current ? personalChapterRef.current.offsetLeft - leftPad : maxShift;
      const personalOffset = Math.min(maxShift, Math.max(0, rawPersonal));

      setMetrics((prev) =>
        prev.maxShift === maxShift && prev.runwayHeight === runwayHeight && prev.personalOffset === personalOffset
          ? prev
          : { maxShift, runwayHeight, personalOffset },
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(track);
    return () => observer.disconnect();
  }, [professional.length, personal.length]);

  useEffect(() => {
    if (metrics.runwayHeight > 0) lenis?.resize();
  }, [metrics.runwayHeight, lenis]);

  const { scrollYProgress } = useScroll({
    target: runwayRef,
    offset: ["start start", "end end"],
  });

  const x = useTransform(scrollYProgress, [0, 1], [0, -metrics.maxShift]);
  const kanjiX = useTransform(scrollYProgress, [0, 1], [40, -220]);
  const velocity = useVelocity(scrollYProgress);
  const rawSkew = useTransform(velocity, [-1.5, 0, 1.5], [1.4, 0, -1.4]);
  const skewX = useSpring(rawSkew, { stiffness: 260, damping: 32 });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (metrics.maxShift <= 0 || totalProjects === 0) return;
    const shift = latest * metrics.maxShift;
    const nextChapter = metrics.personalOffset > 0 && shift >= metrics.personalOffset - 80 ? "personal" : "profesional";
    setActiveChapter((prev) => (prev === nextChapter ? prev : nextChapter));

    const nextIdx = Math.min(totalProjects, Math.max(1, Math.round(latest * (totalProjects - 1)) + 1));
    setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));
  });

  const scrollToChapter = (chapter: "profesional" | "personal") => {
    const runway = runwayRef.current;
    if (!runway) return;
    const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
    const targetY = chapter === "profesional" ? runwayTop : runwayTop + metrics.personalOffset;
    if (lenis) lenis.scrollTo(targetY, { duration: 1.1 });
    else window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  const trackContent = (
    <>
      <ChapterCard
        id="projects-profesional"
        code="03.1"
        title="Profesional"
        titleJp="実務"
        kanji="実"
        count={professional.length}
        description="Proyek yang saya kerjakan untuk perusahaan atau klien dan dipakai langsung di lingkungan kerja."
      />

      {professional.length === 0 ? (
        <p className="w-[240px] shrink-0 text-sm text-secondary">Belum ada proyek di bagian ini.</p>
      ) : (
        professional.map((project, i) => (
          <HorizontalProjectCard
            key={project.slug}
            project={project}
            index={i}
            featured
            cardClass="w-[82vw] sm:w-[440px] md:w-[500px] lg:w-[530px]"
            aspectClass="aspect-[4/3] w-full"
            rotateClass={prefersReducedMotion ? "" : "-rotate-1"}
          />
        ))
      )}

      <div ref={personalChapterRef} className="ml-4 shrink-0 md:ml-8">
        <ChapterCard
          id="projects-personal"
          code="03.2"
          title="Personal"
          titleJp="個人"
          kanji="個"
          count={personal.length}
          description="Proyek pribadi dan eksplorasi dari ide sendiri, mulai dari aplikasi mobile sampai alat bantu ngoding."
        />
      </div>

      {personal.length === 0 ? (
        <p className="w-[240px] shrink-0 text-sm text-secondary">Belum ada proyek di bagian ini.</p>
      ) : (
        personal.map((project, i) => {
          const preset = personalPresets[i % personalPresets.length];
          return (
            <HorizontalProjectCard
              key={project.slug}
              project={project}
              index={professional.length + i}
              cardClass={preset.card}
              aspectClass={preset.aspect}
              rotateClass={prefersReducedMotion ? "" : preset.rotate}
              staggerClass={prefersReducedMotion ? "" : preset.stagger}
            />
          );
        })
      )}
    </>
  );

  if (prefersReducedMotion) {
    return (
      <div className="mt-12 overflow-x-auto pb-8">
        <div className="flex w-max items-center gap-8 pl-6 pr-12 sm:gap-12 md:pl-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] lg:pl-[max(6rem,calc((100vw-80rem)/2+6rem))]">
          {trackContent}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={runwayRef}
      className="relative mt-10 md:mt-14"
      style={metrics.runwayHeight > 0 ? { height: `${metrics.runwayHeight}px` } : undefined}
    >
      <div ref={viewportRef} className="sticky top-0 flex h-[100svh] flex-col justify-between overflow-hidden pb-7 pt-20 md:pb-10 md:pt-24">
        {/* Kanji 作品 ("karya") di latar belakang, bergeser perlahan mengikuti scroll horizontal */}
        <motion.div
          style={{ x: kanjiX }}
          className="text-outline pointer-events-none absolute -left-[4vw] top-[14%] select-none font-jp text-[38vw] leading-none"
        >
          <span aria-hidden>作品</span>
        </motion.div>

        {/* Navigasi chapter di atas jalur kartu */}
        <div className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-6 lg:pl-24">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => scrollToChapter("profesional")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-300 ${
                activeChapter === "profesional" ? "bg-primary text-white" : "bg-tertiary text-secondary hover:text-primary"
              }`}
            >
              03.1 Profesional ({professional.length})
            </button>
            <button
              type="button"
              onClick={() => scrollToChapter("personal")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-300 ${
                activeChapter === "personal" ? "bg-primary text-white" : "bg-tertiary text-secondary hover:text-primary"
              }`}
            >
              03.2 Personal ({personal.length})
            </button>
          </div>
          <p className="hidden text-xs uppercase tracking-[0.2em] text-secondary sm:block">Scroll untuk geser →</p>
        </div>

        {/* Jalur horizontal proyek */}
        <div className="relative z-10 my-auto w-full">
          <motion.div
            ref={trackRef}
            style={{ x, skewX }}
            className="flex w-max items-center gap-8 pl-6 pr-12 will-change-transform sm:gap-12 md:gap-14 md:pl-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] md:pr-[14vw] lg:gap-16 lg:pl-[max(6rem,calc((100vw-80rem)/2+6rem))]"
          >
            {trackContent}
          </motion.div>
        </div>

        {/* Progress bar & penghitung di bawah */}
        <div className="relative z-10 mx-auto flex w-full max-w-7xl items-center gap-5 px-6 lg:pl-24">
          <div className="h-[2px] flex-1 overflow-hidden rounded-full bg-line">
            <motion.div className="h-full origin-left bg-primary" style={{ scaleX: scrollYProgress }} />
          </div>
          <span className="shrink-0 text-xs tabular-nums tracking-[0.15em] text-secondary">
            {String(activeIndex).padStart(2, "0")} / {String(totalProjects).padStart(2, "0")}
          </span>
        </div>
      </div>
    </div>
  );
}
