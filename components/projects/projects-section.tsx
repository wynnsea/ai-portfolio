import type { Project } from "@/lib/projects";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import { ProjectsHorizontal } from "@/components/projects/projects-horizontal";
import { Wave } from "@/components/wave";
import { EmptyState } from "@/components/empty-state";

export function ProjectsSection({ projects }: { projects: Project[] }) {
  const professional = projects.filter((p) => p.scope === "Profesional");
  const personal = projects.filter((p) => p.scope === "Personal");

  return (
    /* overflow-x-clip menjaga sticky horizontal scroll tetap jalan tanpa memicu scroll samping di halaman */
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
        <Reveal>
          <p className="mb-6 text-xs uppercase tracking-[0.25em] text-secondary">03 / Karya Pilihan</p>
        </Reveal>
        <Reveal delay={0.1} className="flex flex-col gap-6 border-b border-line pb-10 md:flex-row md:items-end md:justify-between">
          <h2 className="text-[clamp(3rem,9vw,7rem)] font-light leading-none tracking-[-0.05em]">
            Proyek
            <sup className="ml-2 align-top text-lg font-normal tracking-normal text-secondary md:text-2xl">
              ({String(projects.length).padStart(2, "0")})
            </sup>
          </h2>
          <p className="max-w-sm text-sm leading-relaxed text-secondary">
            Kumpulan proyek integrasi AI, web, dan aplikasi mobile yang saya kerjakan, dipisah antara proyek profesional dan proyek personal. Scroll ke bawah buat menyusuri kartunya ke samping.
          </p>
        </Reveal>
      </div>

      {projects.length === 0 ? (
        <div className="relative mx-auto max-w-7xl px-6 lg:pl-24">
          <EmptyState kanji="作" title="Belum ada proyek" description="Proyek lagi disiapin, ditunggu ya." className="mt-16 md:mt-24" />
        </div>
      ) : (
        <ProjectsHorizontal professional={professional} personal={personal} />
      )}
    </section>
  );
}
