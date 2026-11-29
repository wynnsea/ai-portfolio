import type { Project } from "@/lib/projects";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import { FeaturedProjectCard, ProjectCard, type CardLayout } from "@/components/projects/project-card";
import { Wave } from "@/components/wave";
import { EmptyState } from "@/components/empty-state";

// Susunan "berantakan" yang disengaja: lebar, posisi, rasio, kemiringan, dan kecepatan parallax berbeda.
const layouts: CardLayout[] = [
  { wrap: "w-[92%] md:w-[44%] md:ml-[3%]", aspect: "aspect-[4/5]", offset: 50, rotate: "-rotate-2" },
  { wrap: "w-[84%] ml-auto md:w-[34%] md:mr-[7%] md:-mt-[30%]", aspect: "aspect-square", offset: -60, rotate: "rotate-[2.5deg]" },
  { wrap: "w-[88%] ml-[4%] md:w-[30%] md:ml-[30%] md:mt-[12%]", aspect: "aspect-[3/4]", offset: 90, rotate: "-rotate-1" },
  { wrap: "w-[90%] ml-auto md:w-[40%] md:mr-[1%] md:-mt-[6%]", aspect: "aspect-[4/3]", offset: -40, rotate: "rotate-[1.5deg]" },
  { wrap: "w-[86%] md:w-[36%] md:ml-[6%] md:-mt-[10%]", aspect: "aspect-[4/5]", offset: 80, rotate: "rotate-2" },
  { wrap: "w-[88%] ml-auto md:w-[32%] md:mr-[16%] md:-mt-[2%]", aspect: "aspect-square", offset: -80, rotate: "-rotate-[2.5deg]" },
];

type ProjectGroupProps = {
  id: string;
  code: string;
  title: string;
  titleJp: string;
  description: string;
  items: Project[];
};

function ProjectGroup({ id, code, title, titleJp, description, items }: ProjectGroupProps) {
  return (
    <div id={id} className="scroll-mt-28">
      <Reveal className="flex flex-col gap-4 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-secondary">
            {code} / <span className="font-jp">{titleJp}</span>
          </p>
          <h3 className="mt-2 text-3xl leading-none md:text-5xl">
            {title}
            <sup className="ml-2 align-top font-sans text-sm font-normal tracking-normal text-secondary md:text-lg">
              ({String(items.length).padStart(2, "0")})
            </sup>
          </h3>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-secondary">{description}</p>
      </Reveal>

      {items.length === 0 ? (
        <p className="mt-10 text-sm text-secondary">Belum ada proyek di bagian ini.</p>
      ) : items.length === 1 ? (
        <div className="mt-10 md:mt-14">
          <FeaturedProjectCard project={items[0]} index={0} />
        </div>
      ) : (
        <div className="mt-16 flex flex-col gap-24 md:mt-24 md:gap-0 md:pb-16">
          {items.map((project, i) => (
            <ProjectCard key={project.slug} project={project} index={i} layout={layouts[i % layouts.length]} />
          ))}
        </div>
      )}
    </div>
  );
}

export function ProjectsSection({ projects }: { projects: Project[] }) {
  const professional = projects.filter((p) => p.scope === "Profesional");
  const personal = projects.filter((p) => p.scope === "Personal");

  return (
    <section id="projects" className="relative overflow-hidden bg-white py-28 md:py-40">
      <Wave from="tertiary" />
      {/* Kanji 作品 ("karya") di latar belakang, bergerak lebih lambat */}
      <Parallax
        offset={260}
        className="text-outline pointer-events-none absolute -left-[4vw] top-[20%] select-none font-jp text-[38vw] leading-none"
      >
        <span aria-hidden>作品</span>
      </Parallax>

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
            Kumpulan proyek integrasi AI, web, dan aplikasi mobile yang saya kerjakan, dipisah antara proyek profesional dan proyek personal. Klik kartunya buat lihat cerita lengkapnya.
          </p>
        </Reveal>

        {projects.length === 0 ? (
          <EmptyState kanji="作" title="Belum ada proyek" description="Proyek lagi disiapin, ditunggu ya." className="mt-16 md:mt-24" />
        ) : (
          <div className="mt-16 space-y-24 md:mt-24 md:space-y-32">
            <ProjectGroup
              id="projects-profesional"
              code="03.1"
              title="Profesional"
              titleJp="実務"
              description="Proyek yang saya kerjakan untuk perusahaan atau klien dan dipakai langsung di lingkungan kerja."
              items={professional}
            />
            <ProjectGroup
              id="projects-personal"
              code="03.2"
              title="Personal"
              titleJp="個人"
              description="Proyek pribadi dan eksplorasi dari ide sendiri, mulai dari aplikasi mobile sampai alat bantu ngoding."
              items={personal}
            />
          </div>
        )}
      </div>
    </section>
  );
}
