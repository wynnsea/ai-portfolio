import { after, connection } from "next/server";
import { ensureTranslations } from "@/lib/i18n/auto-translate";
import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { notFound } from "next/navigation";
import { getPublicProject, getPublicProjects, getPublicSettings } from "@/lib/public-api";
import { Parallax } from "@/components/motion/parallax";
import { ParallaxMedia } from "@/components/motion/parallax-media";
import { Reveal } from "@/components/motion/reveal";
import { ProjectCover } from "@/components/projects/project-cover";
import { ProjectStageChip } from "@/components/projects/project-card";
import { ContactFooter } from "@/components/contact-footer";
import { ProjectDetailSkeleton } from "@/components/page-skeleton";
import { ProjectExplainer } from "@/components/ai/project-explainer";
import { fmt, getDictionary, hasLocale, localeMeta, localePath, type Locale } from "@/lib/i18n";
import { languageAlternates } from "@/lib/i18n/seo";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/projects/[slug]">): Promise<Metadata> {
  const { slug, lang } = await params;
  if (!hasLocale(lang)) return {};
  const project = await getPublicProject(slug, lang);
  if (!project) return {};
  const path = `/projects/${encodeURIComponent(project.slug)}`;

  const image = project.cover || "/opengraph-image";
  return {
    title: project.title,
    description: project.summary,
    alternates: { canonical: localePath(lang, path), languages: languageAlternates(path) },
    openGraph: {
      type: "article",
      locale: localeMeta[lang].og,
      title: `${project.title} · ${project.category}`,
      description: project.summary,
      url: localePath(lang, path),
      images: [{ url: image, alt: project.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: project.title,
      description: project.summary,
      images: [image],
    },
  };
}

function SectionLabel({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <p className="text-xs uppercase tracking-[0.25em] text-secondary">
      ({n}) {children}
    </p>
  );
}

// Isi halaman bergantung pada URL (`params`), jadi dirender di dalam <Suspense>.
async function ProjectContent({ params }: { params: PageProps<"/[lang]/projects/[slug]">["params"] }) {
  // Konten yang belum punya terjemahan EN/JA diterjemahkan di belakang layar setelah halaman terkirim.
  // connection() dulu: saat prerender (build/cek dev) baris ini tidak pernah lewat, jadi Date.now() di
  // ensureTranslations hanya berjalan saat melayani pengunjung (error "blocking-prerender-current-time").
  await connection();
  after(ensureTranslations);
  const { slug, lang: rawLang } = await params;
  if (!hasLocale(rawLang)) notFound();
  const lang: Locale = rawLang;
  const t = getDictionary(lang).projectDetail;
  const scopeLabel = getDictionary(lang).projects.scope;
  const [project, projects, settings] = await Promise.all([
    getPublicProject(slug, lang),
    getPublicProjects(lang),
    getPublicSettings(lang),
  ]);
  if (!project) notFound();

  const projectList = projects;
  const index = projects.findIndex((p) => p.slug === slug);
  const next = projectList[(index + 1) % projectList.length];
  const nextIndex = next ? projectList.findIndex((p) => p.slug === next.slug) : 0;
  const gallery = project.gallery ?? [];

  const meta = [
    { label: t.year, value: project.year },
    { label: t.role, value: project.role },
    { label: t.duration, value: project.duration },
    { label: t.category, value: project.category },
  ];

  return (
    <>
    <main className="bg-white">
      {/* Header */}
      <section className="relative overflow-hidden pb-16 pt-32 md:pb-24 md:pt-40">
        <Parallax
          offset={160}
          className="text-outline pointer-events-none absolute -right-[4vw] -top-[4vw] select-none font-jp text-[50vw] leading-none md:text-[36vw]"
        >
          <span aria-hidden>{project.kanji}</span>
        </Parallax>

        <div className="relative mx-auto max-w-7xl px-6 lg:pl-24">
          <Reveal className="flex items-center justify-between text-sm">
            <BackLink href={localePath(lang, "/#projects")} className="group inline-flex items-center gap-2 text-secondary transition-colors hover:text-primary">
              <span aria-hidden className="transition-transform duration-500 ease-expo group-hover:-translate-x-1">←</span> {t.all}
            </BackLink>
            <span className="text-secondary">
              {fmt(t.counter, { n: String(index + 1).padStart(2, "0"), total: String(projectList.length).padStart(2, "0") })}
            </span>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="mt-16 flex flex-wrap items-center gap-3 md:mt-24">
              <p className="font-jp text-lg text-secondary">{project.titleJp}</p>
              <span className="rounded-full bg-tertiary px-3 py-1 text-xs font-medium text-primary">
                {fmt(t.scopeChip, { scope: scopeLabel[project.scope] })}
              </span>
              <ProjectStageChip stage={project.stage} />
            </div>
            <h1 className="mt-2 text-[clamp(3.5rem,12vw,10rem)] font-[250] leading-[0.9] tracking-[-0.06em]">{project.title}</h1>
          </Reveal>

          <Reveal delay={0.2}>
            <p className="mt-8 max-w-3xl text-xl font-light leading-snug tracking-tight md:text-3xl">{project.summary}</p>
          </Reveal>

          <Reveal delay={0.3} className="mt-14 grid grid-cols-2 gap-6 md:grid-cols-4">
            {meta.map((m) => (
              <div key={m.label} className="border-t border-primary pt-4">
                <p className="text-xs uppercase tracking-[0.2em] text-secondary">{m.label}</p>
                <p className="mt-2 text-sm md:text-base">{m.value}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Cover besar dengan parallax di dalam bingkai */}
      <Reveal className="mx-auto max-w-7xl px-6 lg:pl-24">
        <ParallaxMedia className="h-[60svh] md:h-[80svh]">
          <ProjectCover project={project} index={index} variant={0} className="h-full w-full" sizes="100vw" priority grayscale={false} />
        </ParallaxMedia>
      </Reveal>

      {/* Overview & challenge */}
      <section className="mx-auto max-w-7xl space-y-24 px-6 py-28 md:py-40 lg:pl-24">
        <Reveal>
          <ProjectExplainer slug={project.slug} />
        </Reveal>

        <Reveal className="grid gap-6 md:grid-cols-12">
          <div className="md:col-span-4">
            <SectionLabel n="01">{t.overview}</SectionLabel>
          </div>
          <p className="text-xl font-light leading-relaxed tracking-tight md:col-span-8 md:text-2xl">{project.overview}</p>
        </Reveal>

        <Reveal className="grid gap-6 md:grid-cols-12">
          <div className="md:col-span-4">
            <SectionLabel n="02">{t.challenge}</SectionLabel>
          </div>
          <p className="text-base leading-relaxed text-secondary md:col-span-8 md:text-lg">{project.challenge}</p>
        </Reveal>

        <div className="grid gap-6 md:grid-cols-12">
          <Reveal className="md:col-span-4">
            <SectionLabel n="03">{t.approach}</SectionLabel>
          </Reveal>
          <ol className="md:col-span-8">
            {project.approach.map((step, i) => (
              <Reveal key={i} delay={i * 0.05}>
                <li className="flex gap-6 border-b border-line py-6">
                  <span className="w-8 shrink-0 text-sm text-secondary">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-base leading-relaxed md:text-lg">{step}</span>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Hasil: kartu angka dengan parallax berbeda */}
      <section className="bg-tertiary py-28 md:py-40">
        <div className="mx-auto max-w-7xl px-6 lg:pl-24">
          <Reveal>
            <SectionLabel n="04">{t.results}</SectionLabel>
          </Reveal>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {project.results.map((r, i) => (
              <Parallax key={r.value} offset={[30, -40, 60][i % 3]}>
                <Reveal delay={i * 0.1}>
                  <div className={`flex aspect-[4/3] flex-col justify-between p-6 md:p-8 ${i === 1 ? "bg-primary text-white" : "bg-white"}`}>
                    <span className="text-xs opacity-50">{String(i + 1).padStart(2, "0")}</span>
                    <div>
                      <p className="text-[clamp(3rem,6vw,5rem)] font-[250] leading-none tracking-[-0.05em]">{r.value}</p>
                      <p className={`mt-3 text-sm ${i === 1 ? "text-white/60" : "text-secondary"}`}>{r.label}</p>
                    </div>
                  </div>
                </Reveal>
              </Parallax>
            ))}
          </div>
        </div>
      </section>

      {/* Galeri: tampilkan gambar galeri proyek jika ada, atau fallback ke cover */}
      <section className="relative overflow-hidden py-28 md:py-40">
        <div className="mx-auto max-w-7xl px-6 lg:pl-24">
          <Reveal>
            <SectionLabel n="05">{t.gallery}</SectionLabel>
          </Reveal>
          {gallery.length > 0 ? (
            <>
              <div className="mt-12 flex flex-col gap-10 md:block">
                <Parallax offset={50} className="md:w-[58%]">
                  <Reveal>
                    <div className="relative aspect-[16/10] w-full overflow-hidden shadow-[0_30px_60px_-30px_rgba(42,86,119,0.3)]">
                      <Image
                        src={gallery[0]}
                        alt={fmt(t.shotAlt, { n: 1, title: project.title })}
                        fill
                        sizes="(min-width: 768px) 58vw, 95vw"
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                  </Reveal>
                </Parallax>
                {gallery[1] && (
                  <Parallax offset={-90} className="w-[80%] self-end md:-mt-[18%] md:ml-auto md:w-[36%]">
                    <Reveal delay={0.1}>
                      <div className="relative aspect-[3/4] w-full overflow-hidden shadow-[0_30px_60px_-30px_rgba(42,86,119,0.3)]">
                        <Image
                          src={gallery[1]}
                          alt={fmt(t.shotAlt, { n: 2, title: project.title })}
                          fill
                          sizes="(min-width: 768px) 36vw, 80vw"
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    </Reveal>
                  </Parallax>
                )}
              </div>
              {gallery.length > 2 && (
                <div className="mt-16 grid gap-8 md:grid-cols-2">
                  {gallery.slice(2).map((src, i) => (
                    <Reveal key={src} delay={i * 0.08}>
                      <div className="relative aspect-[16/10] w-full overflow-hidden shadow-[0_30px_60px_-30px_rgba(42,86,119,0.3)]">
                        <Image
                          src={src}
                          alt={fmt(t.shotAlt, { n: i + 3, title: project.title })}
                          fill
                          sizes="(min-width: 768px) 45vw, 95vw"
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    </Reveal>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="mt-12 flex flex-col gap-10 md:block">
              <Parallax offset={50} className="md:w-[58%]">
                <Reveal>
                  <ProjectCover project={project} index={index} variant={1} className="aspect-[16/10] w-full" grayscale={false} />
                </Reveal>
              </Parallax>
              <Parallax offset={-90} className="w-[80%] self-end md:-mt-[18%] md:ml-auto md:w-[36%]">
                <Reveal delay={0.1}>
                  <ProjectCover project={project} index={index} variant={2} className="aspect-[3/4] w-full" grayscale={false} />
                </Reveal>
              </Parallax>
            </div>
          )}
        </div>
      </section>

      {/* Tech stack & link */}
      <section className="mx-auto max-w-7xl px-6 pb-28 md:pb-40 lg:pl-24">
        <Reveal className="grid gap-10 border-t border-line pt-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <SectionLabel n="06">{t.tech}</SectionLabel>
          </div>
          <div className="md:col-span-8">
            <ul className="flex flex-wrap gap-2">
              {project.stack.map((s) => (
                <li key={s} className="rounded-full border border-line px-4 py-2 text-sm">
                  {s}
                </li>
              ))}
            </ul>
            <div className="mt-10 flex flex-wrap gap-3">
              {project.links.demo && (
                <a href={project.links.demo} className="rounded-full bg-primary px-6 py-3 text-sm text-white transition-opacity hover:opacity-80">
                  {t.demo} ↗
                </a>
              )}
              {project.links.source && (
                <a href={project.links.source} className="rounded-full border border-primary px-6 py-3 text-sm transition-colors hover:bg-primary hover:text-white">
                  {t.source} ↗
                </a>
              )}
            </div>
          </div>
        </Reveal>
      </section>

      {projectList.length > 1 && next && (
        <>
      {/* Proyek berikutnya */}
      <Link href={localePath(lang, `/projects/${next.slug}`)} className="group block border-t border-line">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-24 md:grid-cols-12 md:py-32 lg:pl-24">
          <div className="md:col-span-8">
            <p className="text-xs uppercase tracking-[0.25em] text-secondary">{t.next}</p>
            <p className="mt-4 text-[clamp(3rem,9vw,7.5rem)] font-[250] leading-[0.95] tracking-[-0.05em] transition-transform duration-700 ease-expo group-hover:translate-x-3">
              {next.title} <span className="inline-block transition-transform duration-700 ease-expo group-hover:rotate-45">↗</span>
            </p>
          </div>
          <div className="overflow-hidden md:col-span-4">
            <div className="transition-transform duration-[1200ms] ease-expo group-hover:scale-105">
              <ProjectCover project={next} index={nextIndex} className="aspect-[4/3] w-full" sizes="30vw" />
            </div>
          </div>
        </div>
      </Link>
        </>
      )}
    </main>
    <ContactFooter settings={settings} lang={lang} />
    </>
  );
}

export default function ProjectPage({ params }: PageProps<"/[lang]/projects/[slug]">) {
  return (
    <>
      <Suspense fallback={<ProjectDetailSkeleton />}>
        <ProjectContent params={params} />
      </Suspense>
    </>
  );
}
