import type { Project } from "@/lib/projects";
import { getDictionary, type Locale } from "@/lib/i18n";
import { Parallax } from "@/components/motion/parallax";
import { ProjectsPinned } from "@/components/projects/projects-pinned";
import { Wave } from "@/components/wave";
import { ProjectsHeader } from "@/components/section-headers";
import { EmptyState } from "@/components/empty-state";

export function ProjectsSection({ projects, lang = "id" }: { projects: Project[]; lang?: Locale }) {
  const t = getDictionary(lang).projects;
  const professional = projects.filter((p) => p.scope === "Profesional");
  const personal = projects.filter((p) => p.scope === "Personal");

  return (
    /* overflow-x-clip (bukan overflow-hidden) supaya pin GSAP tetap jalan tanpa memicu scroll samping */
    <section id="projects" className="relative overflow-x-clip bg-white pb-16 pt-28 md:pb-24 md:pt-40">
      <Wave from="tertiary" />

      {projects.length === 0 && (
        <Parallax
          offset={260}
          className="text-outline pointer-events-none absolute -left-[4vw] top-[20%] select-none font-jp text-[38vw] leading-none"
        >
          <span aria-hidden>作品</span>
        </Parallax>
      )}

      <div className="relative mx-auto max-w-7xl px-6 lg:pl-24">
        <ProjectsHeader
          number="03"
          label={t.label}
          title={t.title}
          count={projects.length}
          description={t.description}
        />
      </div>

      {projects.length === 0 ? (
        <div className="relative mx-auto max-w-7xl px-6 lg:pl-24">
          <EmptyState kanji="作" title={t.empty} description={t.emptyDesc} className="mt-16 md:mt-24" />
        </div>
      ) : (
        <ProjectsPinned professional={professional} personal={personal} />
      )}
    </section>
  );
}
