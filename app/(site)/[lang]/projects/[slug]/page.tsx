import { AutoTranslate } from "@/components/auto-translate";
import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getCachedPublicProject, getCachedPublicProjects, getCachedPublicSettings } from "@/lib/public-api-cached";
import { Parallax } from "@/components/motion/parallax";
import { ParallaxMedia } from "@/components/motion/parallax-media";
import { Reveal } from "@/components/motion/reveal";
import { ProjectCover } from "@/components/projects/project-cover";
import { ProjectStageChip } from "@/components/projects/project-card";
import { DetailNav, MetaPanel, NextDive, SectionLabel } from "@/components/detail-parts";
import { DiveLine, DiveStop } from "@/components/ocean/dive-line";
import { Iris } from "@/components/ocean/iris";
import { GlassFrame, Porthole } from "@/components/ocean/porthole";
import { RippleTitle } from "@/components/ocean/ripple-title";
import { Bubbles, Caustics, TiltCard } from "@/components/ocean/sea-fx";
import { Surface } from "@/components/ocean/surface";
import { ContactFooter } from "@/components/contact-footer";
import { ProjectDetailSkeleton } from "@/components/page-skeleton";
import { ProjectExplainer } from "@/components/ai/project-explainer";
import { fmt, getDictionary, hasLocale, localeMeta, localePath, type Locale } from "@/lib/i18n";
import { languageAlternates } from "@/lib/i18n/seo";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/projects/[slug]">): Promise<Metadata> {
  const { slug, lang } = await params;
  if (!hasLocale(lang)) return {};
  const project = await getCachedPublicProject(slug, lang);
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

// Ukuran, letak, dan kecepatan naik tiap gelembung hasil: sengaja tidak seragam
const BUBBLES = [
  { place: "w-[76%] self-start md:w-[31%] md:self-center", drift: 30 },
  { place: "-mt-3 w-[70%] self-end md:mt-24 md:w-[27%] md:self-center", drift: -50 },
  { place: "-mt-3 w-[82%] self-start md:-mt-10 md:w-[34%] md:self-center", drift: 60 },
];

/** Satu hasil = satu gelembung udara. Huruf mengikuti lebar gelembung; teks panjang memakai ukuran lebih kecil. */
function ResultBubble({ value, label, index }: { value: string; label: string; index: number }) {
  // Huruf Jepang selebar ±2 huruf latin
  const width = [...value].reduce((sum, ch) => sum + (ch > "\u2e80" ? 2 : 1), 0);
  const { place, drift } = BUBBLES[index % BUBBLES.length];
  return (
    <li className={place}>
      <Parallax offset={drift}>
        <Surface from={([-1, 1, -1] as const)[index % 3]} delay={index * 0.08}>
          <div className="sea-float" style={{ animationDelay: `${-index * 2.1}s`, animationDuration: `${7 + index}s` }}>
            <div className="air-bubble grid aspect-square place-items-center text-center [container-type:inline-size]">
              <div className="flex max-w-[74%] flex-col items-center gap-[3.5cqw]">
                <p className={`text-balance font-display leading-[1.02] ${width > 11 ? "text-[12.5cqw]" : width > 8 ? "text-[14cqw]" : "text-[17cqw]"}`}>
                  {value}
                </p>
                <p className="text-balance text-[max(0.75rem,4.7cqw)] leading-snug text-primary/75">{label}</p>
              </div>
            </div>
          </div>
        </Surface>
      </Parallax>
    </li>
  );
}

/** Tangkapan layar proyek di dalam bingkai kaca */
function Shot({ src, alt, sizes, aspect }: { src: string; alt: string; sizes: string; aspect: string }) {
  return (
    <TiltCard max={3} className="group rounded-[2rem]">
      <GlassFrame className={aspect}>
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          unoptimized={!src.startsWith("/")}
          className="object-cover transition-transform duration-[1200ms] ease-expo group-hover:scale-[1.03]"
        />
      </GlassFrame>
    </TiltCard>
  );
}

// Isi halaman bergantung pada URL (`params`), jadi dirender di dalam <Suspense>.
async function ProjectContent({ params }: { params: PageProps<"/[lang]/projects/[slug]">["params"] }) {
  const { slug, lang: rawLang } = await params;
  if (!hasLocale(rawLang)) notFound();
  const lang: Locale = rawLang;
  const t = getDictionary(lang).projectDetail;
  const scopeLabel = getDictionary(lang).projects.scope;
  const [project, projects, settings] = await Promise.all([
    getCachedPublicProject(slug, lang),
    getCachedPublicProjects(lang),
    getCachedPublicSettings(lang),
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
  ].filter((m) => m.value);

  const links = [
    { href: project.links.demo, label: t.demo, className: "bg-primary text-white hover:opacity-85" },
    { href: project.links.source, label: t.source, className: "border border-primary hover:bg-primary hover:text-white" },
  ].filter((l) => l.href);

  return (
    <>
      {/* overflow-x-clip (bukan hidden): panel yang hanyut masuk dari samping tidak melebarkan halaman, label sticky tetap jalan */}
      <main className="sea-ink relative overflow-x-clip">
        {/* Header */}
        <section className="relative overflow-hidden pb-14 pt-32 md:pb-20 md:pt-40">
          <Bubbles count={6} height="95vh" />
          <Parallax
            offset={160}
            className="text-outline pointer-events-none absolute -right-[4vw] -top-[4vw] select-none font-jp text-[50vw] leading-none md:text-[36vw]"
          >
            <span aria-hidden>{project.kanji}</span>
          </Parallax>

          <div className="relative mx-auto max-w-7xl px-6 lg:pl-24">
            <DetailNav href={localePath(lang, "/#projects")} back={t.all}>
              {fmt(t.counter, { n: String(index + 1).padStart(2, "0"), total: String(projectList.length).padStart(2, "0") })}
            </DetailNav>

            <Reveal delay={0.1} className="mt-14 flex flex-wrap items-center gap-3 md:mt-20">
              <p className="font-jp text-lg text-accent">{project.titleJp}</p>
              <span className="rounded-full bg-tertiary px-3 py-1 text-xs font-medium text-primary ring-1 ring-line">
                {fmt(t.scopeChip, { scope: scopeLabel[project.scope] })}
              </span>
              <ProjectStageChip stage={project.stage} />
            </Reveal>
            <RippleTitle className="mt-3 text-[clamp(3.5rem,12vw,10rem)] leading-[0.92]">{project.title}</RippleTitle>

            <Reveal delay={0.2}>
              <p className="mt-8 max-w-3xl text-xl leading-snug tracking-tight md:text-3xl">{project.summary}</p>
            </Reveal>

            <Reveal delay={0.3} className="mt-12 md:mt-14">
              <MetaPanel items={meta} />
            </Reveal>
          </div>
        </section>

        {/* Cover di balik jendela kapal selam, dengan parallax di dalam bingkai */}
        <Iris className="relative mx-auto max-w-7xl px-6 lg:pl-24">
          <Porthole>
            <ParallaxMedia className="h-[50svh] md:h-[76svh]">
              <ProjectCover
                project={project}
                index={index}
                variant={0}
                className="h-full w-full"
                sizes="(min-width: 1280px) 1160px, 95vw"
                priority
                grayscale={false}
              />
            </ParallaxMedia>
          </Porthole>
        </Iris>

        {/* 01-03: digantung di tali penyelam, lentera turun mengikuti bacaan */}
        <div className="relative mx-auto max-w-7xl px-6 pb-20 pt-24 md:pb-28 md:pt-32 lg:pl-24">
          <Surface>
            <ProjectExplainer slug={project.slug} />
          </Surface>

          <DiveLine className="mt-24 space-y-20 md:mt-32 md:space-y-32">
            <DiveStop label={<SectionLabel n="01">{t.overview}</SectionLabel>}>
              <Reveal>
                <p className="text-xl leading-relaxed tracking-tight md:text-2xl md:leading-[1.6]">{project.overview}</p>
              </Reveal>
            </DiveStop>

            <DiveStop label={<SectionLabel n="02">{t.challenge}</SectionLabel>}>
              <Surface from={1}>
                <div className="sea-glass relative overflow-hidden rounded-[2rem] p-6 md:p-10">
                  {/* Tantangan = sesuatu yang tertangkap sonar: cincin jarak & sapuan di pojok panel */}
                  <span aria-hidden className="pointer-events-none absolute -bottom-28 -right-28 size-80 rounded-full border border-accent/15">
                    <span className="absolute inset-[17%] rounded-full border border-accent/15" />
                    <span className="absolute inset-[34%] rounded-full border border-accent/20" />
                    <span className="sonar-sweep absolute inset-0 rounded-full opacity-60" />
                  </span>
                  <p className="relative text-base leading-relaxed text-primary/90 md:text-lg md:leading-[1.8]">{project.challenge}</p>
                </div>
              </Surface>
            </DiveStop>

            <DiveStop label={<SectionLabel n="03">{t.approach}</SectionLabel>}>
              <ol className="space-y-4">
                {project.approach.map((step, i) => (
                  <li key={i} className={i % 2 ? "md:pl-10" : "md:pr-10"}>
                    <Surface from={i % 2 ? 1 : -1}>
                      <div className="sea-glass flex items-start gap-4 rounded-[1.75rem] p-4 md:gap-6 md:p-6">
                        <span className="air-bubble grid size-11 shrink-0 place-items-center text-sm tabular-nums md:size-12">{i + 1}</span>
                        <p className="self-center text-base leading-relaxed md:text-lg">{step}</p>
                      </div>
                    </Surface>
                  </li>
                ))}
              </ol>
            </DiveStop>
          </DiveLine>
        </div>

        {/* 04 Hasil: gelembung udara yang naik dengan kecepatan berbeda */}
        {project.results.length > 0 && (
          <section className="relative overflow-hidden py-20 md:py-28">
            <Bubbles height="110vh" />
            <div className="relative mx-auto max-w-7xl px-6 lg:pl-24">
              <Reveal>
                <SectionLabel n="04">{t.results}</SectionLabel>
              </Reveal>
              <ul className="mt-10 flex flex-col md:mt-4 md:flex-row md:flex-wrap md:justify-between md:gap-y-10">
                {project.results.map((r, i) => (
                  <ResultBubble key={r.value} value={r.value} label={r.label} index={i} />
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* 05 Galeri: gambar galeri proyek kalau ada, selain itu potongan cover */}
        <section className="relative overflow-hidden py-20 md:py-28">
          <div className="relative mx-auto max-w-7xl px-6 lg:pl-24">
            <Reveal>
              <SectionLabel n="05">{t.gallery}</SectionLabel>
            </Reveal>
            <div className="mt-12 flex flex-col gap-10 md:block">
              <Parallax offset={50} className="md:w-[60%]">
                <Surface from={-1}>
                  {gallery[0] ? (
                    <Shot src={gallery[0]} alt={fmt(t.shotAlt, { n: 1, title: project.title })} sizes="(min-width: 768px) 58vw, 95vw" aspect="aspect-[16/10]" />
                  ) : (
                    <GlassFrame className="aspect-[16/10]">
                      <ProjectCover project={project} index={index} variant={1} className="h-full w-full" sizes="58vw" grayscale={false} />
                    </GlassFrame>
                  )}
                </Surface>
              </Parallax>
              {(gallery[1] || gallery.length === 0) && (
                <Parallax offset={-90} className="w-[80%] self-end md:-mt-[18%] md:ml-auto md:w-[36%]">
                  <Surface from={1} delay={0.1}>
                    {gallery[1] ? (
                      <Shot src={gallery[1]} alt={fmt(t.shotAlt, { n: 2, title: project.title })} sizes="(min-width: 768px) 36vw, 80vw" aspect="aspect-[3/4]" />
                    ) : (
                      <GlassFrame className="aspect-[3/4]">
                        <ProjectCover project={project} index={index} variant={2} className="h-full w-full" sizes="36vw" grayscale={false} />
                      </GlassFrame>
                    )}
                  </Surface>
                </Parallax>
              )}
            </div>
            {gallery.length > 2 && (
              <div className="mt-16 grid gap-8 md:grid-cols-2">
                {gallery.slice(2).map((src, i) => (
                  <Surface key={src} delay={i * 0.08}>
                    <Shot src={src} alt={fmt(t.shotAlt, { n: i + 3, title: project.title })} sizes="(min-width: 768px) 45vw, 95vw" aspect="aspect-[16/10]" />
                  </Surface>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 06 Teknologi & tautan */}
        <section className="relative mx-auto max-w-7xl px-6 pb-24 pt-8 md:pb-32 lg:pl-24">
          <Surface>
            <div className="sea-glass relative grid gap-8 overflow-hidden rounded-[2rem] p-6 md:grid-cols-12 md:gap-6 md:rounded-[2.5rem] md:p-10">
              <Caustics className="opacity-25" />
              <div className="relative md:col-span-4">
                <SectionLabel n="06">{t.tech}</SectionLabel>
              </div>
              <div className="relative md:col-span-8">
                <ul className="flex flex-wrap gap-2.5">
                  {project.stack.map((s, i) => (
                    <li
                      key={s}
                      className="sea-float rounded-full border border-foam/15 bg-foam/[0.06] px-4 py-2 text-sm"
                      style={{ animationDelay: `${-((i * 1.3) % 6)}s`, animationDuration: `${5 + (i % 3)}s` }}
                    >
                      {s}
                    </li>
                  ))}
                </ul>
                {links.length > 0 && (
                  <div className="mt-8 flex flex-wrap gap-3">
                    {links.map((l) => (
                      <a
                        key={l.label}
                        href={l.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={fmt(t.openAria, { title: project.title, cta: l.label })}
                        className={`rounded-full px-6 py-3 text-sm transition-[opacity,background-color,color] duration-300 ${l.className}`}
                      >
                        {l.label} <span aria-hidden>↗</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Surface>
        </section>

        {/* Proyek berikutnya */}
        {projectList.length > 1 && next && (
          <NextDive href={localePath(lang, `/projects/${next.slug}`)} label={t.next} title={next.title}>
            <ProjectCover project={next} index={nextIndex} className="h-full w-full" sizes="(min-width: 768px) 38vw, 90vw" grayscale={false} />
          </NextDive>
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
      <Suspense fallback={null}>
        <AutoTranslate />
      </Suspense>
    </>
  );
}
