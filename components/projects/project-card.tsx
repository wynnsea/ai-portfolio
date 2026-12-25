"use client";

import Link from "next/link";
import type { Project } from "@/lib/projects";
import { ProjectCover } from "@/components/projects/project-cover";
import { useI18n } from "@/components/providers/i18n-provider";

export function ProjectStageChip({ stage }: { stage: Project["stage"] }) {
  // `stage` = nilai database (menentukan warna); teksnya dari kamus
  const label = useI18n().t.projects.stage[stage];
  const isLive = stage === "Live";
  const tone = isLive
    ? "bg-emerald-400/15 text-emerald-200 ring-emerald-300/30"
    : "bg-tertiary text-secondary ring-line";
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ${tone}`}>
      <span aria-hidden className={`size-1.5 rounded-full ${isLive ? "bg-emerald-300 shadow-[0_0_8px_1px] shadow-emerald-300/70" : "bg-secondary/60"}`} />
      {label}
    </span>
  );
}

type HorizontalProjectCardProps = {
  project: Project;
  index: number;
  featured?: boolean;
  cardClass?: string;
  aspectClass?: string;
  rotateClass?: string;
  staggerClass?: string;
};

export function HorizontalProjectCard({
  project,
  index,
  featured = false,
  cardClass = "",
  aspectClass = "aspect-[4/3] w-full",
  rotateClass = "",
  staggerClass = "",
}: HorizontalProjectCardProps) {
  const { t, href } = useI18n();
  return (
    <div className={`shrink-0 transition-transform duration-700 ease-expo ${staggerClass} ${cardClass}`}>
      <Link
        href={href(`/projects/${project.slug}`)}
        prefetch
        className={`group block transition-[rotate,translate] duration-700 ease-expo hover:-translate-y-2 hover:rotate-0 ${rotateClass}`}
      >
        <div className="relative max-h-[42svh] overflow-hidden rounded-[1.75rem] ring-1 ring-foam/20 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.7)]">
          <div className="transition-transform duration-[1200ms] ease-expo group-hover:scale-[1.05]">
            <ProjectCover
              project={project}
              index={index}
              className={`${aspectClass} max-h-[42svh]`}
              sizes={featured ? "(min-width: 768px) 520px, 84vw" : "(min-width: 768px) 410px, 82vw"}
              grayscale={false}
            />
          </div>

          <span className="pointer-events-none absolute left-1/2 top-1/2 grid size-20 -translate-x-1/2 -translate-y-1/2 scale-0 place-items-center rounded-full bg-white text-xs font-medium uppercase tracking-[0.2em] text-primary transition-transform duration-500 ease-expo group-hover:scale-100 md:size-24">
            {t.common.view}
          </span>
        </div>

        <div className="mt-4 flex items-start justify-between gap-4 md:mt-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs text-secondary">
                {String(index + 1).padStart(2, "0")} · {project.category} · {project.year}
              </p>
              <ProjectStageChip stage={project.stage} />
            </div>
            <h4 className="mt-1.5 truncate font-heading text-2xl font-normal tracking-tight md:text-3xl">{project.title}</h4>
            <p className="mt-1.5 line-clamp-2 max-w-md text-sm leading-relaxed text-secondary">{project.summary}</p>
            {featured && project.stack.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {project.stack.slice(0, 3).map((item) => (
                  <li key={item} className="rounded-full bg-tertiary px-2.5 py-0.5 text-[11px] text-primary">
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <span
            aria-hidden
            className="mt-1 grid size-10 shrink-0 place-items-center rounded-full border border-line transition-all duration-500 ease-expo group-hover:rotate-45 group-hover:border-primary group-hover:bg-primary group-hover:text-white"
          >
            ↗
          </span>
        </div>
      </Link>
    </div>
  );
}
