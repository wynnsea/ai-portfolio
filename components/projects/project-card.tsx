import Link from "next/link";
import type { Project } from "@/lib/projects";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import { ProjectCover } from "@/components/projects/project-cover";

export type CardLayout = {
  /** Lebar & posisi di desktop, sengaja tidak rata agar terkesan acak */
  wrap: string;
  aspect: string;
  /** Kecepatan parallax (px). Nilai berbeda per card = kedalaman berbeda */
  offset: number;
  rotate: string;
};

export function ProjectStageChip({ stage }: { stage: Project["stage"] }) {
  const isLive = stage === "Live";
  const tone = isLive
    ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
    : "bg-tertiary text-secondary ring-line";
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ${tone}`}>
      <span aria-hidden className={`size-1.5 rounded-full ${isLive ? "bg-emerald-500" : "bg-secondary/60"}`} />
      {stage}
    </span>
  );
}

export function ProjectCard({ project, index, layout }: { project: Project; index: number; layout: CardLayout }) {
  return (
    <Parallax offset={layout.offset} className={`relative hover:z-20 ${layout.wrap}`}>
      <Reveal>
        <Link
          href={`/projects/${project.slug}`}
          className={`group block transition-[rotate,translate] duration-700 ease-expo hover:-translate-y-2 hover:rotate-0 ${layout.rotate}`}
        >
          <div className="relative overflow-hidden shadow-[0_30px_60px_-30px_rgba(42,86,119,0.35)]">
            <div className="transition-transform duration-[1200ms] ease-expo group-hover:scale-[1.06]">
              <ProjectCover project={project} index={index} className={layout.aspect} sizes="(min-width: 768px) 45vw, 90vw" grayscale={false} />
            </div>

            {/* Lingkaran "View" muncul saat hover */}
            <span className="pointer-events-none absolute left-1/2 top-1/2 grid size-24 -translate-x-1/2 -translate-y-1/2 scale-0 place-items-center rounded-full bg-white text-xs font-medium uppercase tracking-[0.2em] text-primary transition-transform duration-500 ease-expo group-hover:scale-100">
              Lihat
            </span>
          </div>

          <div className="mt-5 flex items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs text-secondary">
                  {String(index + 1).padStart(2, "0")} · {project.category} · {project.year}
                </p>
                <ProjectStageChip stage={project.stage} />
              </div>
              <h4 className="mt-1.5 font-heading text-2xl font-normal tracking-tight md:text-3xl">{project.title}</h4>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-secondary">{project.summary}</p>
            </div>
            <span
              aria-hidden
              className="mt-1 grid size-10 shrink-0 place-items-center rounded-full border border-line transition-all duration-500 ease-expo group-hover:rotate-45 group-hover:border-primary group-hover:bg-primary group-hover:text-white"
            >
              ↗
            </span>
          </div>
        </Link>
      </Reveal>
    </Parallax>
  );
}

export function FeaturedProjectCard({ project, index }: { project: Project; index: number }) {
  const roleDuration = [project.role, project.duration].filter(Boolean).join(" · ");

  return (
    <Reveal>
      <Link href={`/projects/${project.slug}`} className="group grid items-center gap-8 md:grid-cols-12 md:gap-12">
        <div className="relative overflow-hidden shadow-[0_30px_60px_-30px_rgba(42,86,119,0.35)] md:col-span-7">
          <div className="transition-transform duration-[1200ms] ease-expo group-hover:scale-[1.04]">
            <ProjectCover
              project={project}
              index={index}
              className="aspect-[4/3] w-full"
              sizes="(min-width: 768px) 58vw, 92vw"
              grayscale={false}
            />
          </div>

          <span className="pointer-events-none absolute left-1/2 top-1/2 grid size-24 -translate-x-1/2 -translate-y-1/2 scale-0 place-items-center rounded-full bg-white text-xs font-medium uppercase tracking-[0.2em] text-primary transition-transform duration-500 ease-expo group-hover:scale-100">
            Lihat
          </span>
        </div>

        <div className="md:col-span-5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs text-secondary">
              {String(index + 1).padStart(2, "0")} · {project.category} · {project.year}
            </p>
            <ProjectStageChip stage={project.stage} />
          </div>
          <h4 className="mt-2 font-heading text-3xl leading-tight tracking-tight md:text-4xl">{project.title}</h4>
          {roleDuration && <p className="mt-2 text-xs text-secondary">{roleDuration}</p>}
          <p className="mt-4 text-sm leading-relaxed text-secondary md:text-base">{project.summary}</p>
          {project.stack.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-1.5">
              {project.stack.slice(0, 5).map((item) => (
                <li key={item} className="rounded-full bg-tertiary px-2.5 py-1 text-[11px] text-primary">
                  {item}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-6 inline-flex items-center gap-3">
            <span className="border-b border-primary pb-0.5 text-sm font-medium">Lihat cerita proyek</span>
            <span
              aria-hidden
              className="grid size-10 shrink-0 place-items-center rounded-full border border-line transition-all duration-500 ease-expo group-hover:rotate-45 group-hover:border-primary group-hover:bg-primary group-hover:text-white"
            >
              ↗
            </span>
          </div>
        </div>
      </Link>
    </Reveal>
  );
}
