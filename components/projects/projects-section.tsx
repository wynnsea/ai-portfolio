import type { Project } from "@/lib/projects";
import { Parallax } from "@/components/motion/parallax";
import { ProjectsPinned } from "@/components/projects/projects-pinned";
import { Wave } from "@/components/wave";
import { ProjectsHeader } from "@/components/section-headers";
import { EmptyState } from "@/components/empty-state";

export function ProjectsSection({ projects }: { projects: Project[] }) {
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
          label="03 / Karya Pilihan"
          title="Proyek"
          count={projects.length}
          description="Kumpulan proyek integrasi AI, web, dan aplikasi mobile yang saya kerjakan, dipisah antara proyek profesional dan proyek personal. Scroll pelan-pelan, proyeknya bergantian satu per satu."
        />
      </div>

      {projects.length === 0 ? (
        <div className="relative mx-auto max-w-7xl px-6 lg:pl-24">
          <EmptyState kanji="作" title="Belum ada proyek" description="Proyek lagi disiapin, ditunggu ya." className="mt-16 md:mt-24" />
        </div>
      ) : (
        <ProjectsPinned professional={professional} personal={personal} />
      )}
    </section>
  );
}
