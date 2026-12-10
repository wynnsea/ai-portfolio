import { after, connection } from "next/server";
import { ensureTranslations } from "@/lib/i18n/auto-translate";
import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { getPublicActivities, getPublicActivity, getPublicSettings } from "@/lib/public-api";
import { activitySlug } from "@/lib/activities";
import { Parallax } from "@/components/motion/parallax";
import { ParallaxMedia } from "@/components/motion/parallax-media";
import { Reveal } from "@/components/motion/reveal";
import { ProjectCover } from "@/components/projects/project-cover";
import { ActivityGallery } from "@/components/activities/activity-gallery";
import { ContactFooter } from "@/components/contact-footer";
import { ProjectDetailSkeleton } from "@/components/page-skeleton";
import { fmt, getDictionary, hasLocale, localeMeta, localePath, type Locale } from "@/lib/i18n";
import { languageAlternates } from "@/lib/i18n/seo";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/activities/[slug]">): Promise<Metadata> {
  const { slug, lang } = await params;
  if (!hasLocale(lang)) return {};
  const activity = await getPublicActivity(slug, lang);
  if (!activity) return {};

  const path = `/activities/${encodeURIComponent(slug)}`;
  const image = activity.photos?.[0] || "/opengraph-image";
  return {
    title: activity.title,
    description: activity.description,
    alternates: { canonical: localePath(lang, path), languages: languageAlternates(path) },
    openGraph: {
      type: "article",
      locale: localeMeta[lang].og,
      title: `${activity.title} · ${activity.organizer}`,
      description: activity.description,
      url: localePath(lang, path),
      images: [{ url: image, alt: activity.title }],
    },
    twitter: { card: "summary_large_image", title: activity.title, description: activity.description, images: [image] },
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
async function ActivityContent({ params }: { params: PageProps<"/[lang]/activities/[slug]">["params"] }) {
  // Konten yang belum punya terjemahan EN/JA diterjemahkan di belakang layar setelah halaman terkirim.
  // connection() dulu: saat prerender (build/cek dev) baris ini tidak pernah lewat, jadi Date.now() di
  // ensureTranslations hanya berjalan saat melayani pengunjung (error "blocking-prerender-current-time").
  await connection();
  after(ensureTranslations);
  const { slug, lang: rawLang } = await params;
  if (!hasLocale(rawLang)) notFound();
  const lang: Locale = rawLang;
  const t = getDictionary(lang).activities;

  const [activities, settings] = await Promise.all([getPublicActivities(lang), getPublicSettings(lang)]);
  const index = activities.findIndex((a) => activitySlug(a) === slug);
  if (index < 0) notFound();
  const activity = activities[index];
  const next = activities.length > 1 ? activities[(index + 1) % activities.length] : null;
  const nextIndex = next ? activities.indexOf(next) : 0;
  const photos = activity.photos ?? [];
  const cover = photos[0];

  const meta = [
    { label: t.role, value: activity.role },
    { label: t.organizer, value: activity.organizer },
    { label: t.year, value: activity.year },
    { label: t.category, value: activity.category },
  ].filter((m) => m.value);

  return (
    <>
      <main className="bg-white">
        {/* Header */}
        <section className="relative overflow-hidden pb-16 pt-32 md:pb-24 md:pt-40">
          <Parallax
            offset={160}
            className="text-outline pointer-events-none absolute -right-[4vw] -top-[4vw] select-none font-jp text-[50vw] leading-none md:text-[36vw]"
          >
            <span aria-hidden>{activity.kanji}</span>
          </Parallax>

          <div className="relative mx-auto max-w-7xl px-6 lg:pl-24">
            <Reveal className="flex items-center justify-between text-sm">
              <BackLink
                href={localePath(lang, "/activities")}
                className="group inline-flex items-center gap-2 text-secondary transition-colors hover:text-primary"
              >
                <span aria-hidden className="transition-transform duration-500 ease-expo group-hover:-translate-x-1">
                  ←
                </span>{" "}
                {t.all}
              </BackLink>
              <span className="text-secondary">
                {fmt(t.counter, { n: String(index + 1).padStart(2, "0"), total: String(activities.length).padStart(2, "0") })}
              </span>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="mt-16 flex flex-wrap items-center gap-3 md:mt-24">
                {activity.titleJp && <p className="font-jp text-lg text-secondary">{activity.titleJp}</p>}
                {activity.category && (
                  <span className="rounded-full bg-tertiary px-3 py-1 text-xs font-medium text-primary">{activity.category}</span>
                )}
              </div>
              <h1 className="mt-2 text-[clamp(3rem,10vw,8.5rem)] font-[250] leading-[0.92] tracking-[-0.05em]">{activity.title}</h1>
            </Reveal>

            {activity.description && (
              <Reveal delay={0.2}>
                <p className="mt-8 max-w-3xl text-xl font-light leading-snug tracking-tight md:text-3xl">{activity.description}</p>
              </Reveal>
            )}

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

        {/* Tanpa foto: cover kanji. Kalau ada foto, langsung tampil utuh di Dokumentasi (tidak dipotong) */}
        {!cover && (
          <Reveal className="mx-auto max-w-7xl px-6 pb-28 lg:pl-24">
            <ParallaxMedia className="h-[56svh] md:h-[70svh]">
              <ProjectCover project={activity} index={index} variant={0} className="h-full w-full" sizes="100vw" priority />
            </ParallaxMedia>
          </Reveal>
        )}

        {/* Dokumentasi: semua foto utuh */}
        {photos.length > 0 && (
          <section className="mx-auto max-w-7xl px-6 pb-28 md:pb-40 lg:pl-24">
            <Reveal className="mb-12 flex items-end justify-between gap-6 border-b border-line pb-6">
              <SectionLabel n="01">{t.gallery}</SectionLabel>
              <span className="text-xs text-secondary">{fmt(t.photos, { n: photos.length })}</span>
            </Reveal>
            <ActivityGallery activity={activity} index={index} />
          </section>
        )}

        {/* Kegiatan berikutnya */}
        {next && (
          <Link href={localePath(lang, `/activities/${activitySlug(next)}`)} className="group block border-t border-line">
            <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-24 md:grid-cols-12 md:py-32 lg:pl-24">
              <div className="md:col-span-8">
                <p className="text-xs uppercase tracking-[0.25em] text-secondary">{t.next}</p>
                <p className="mt-4 text-[clamp(2.6rem,7vw,6rem)] font-[250] leading-[0.95] tracking-[-0.05em] transition-transform duration-700 ease-expo group-hover:translate-x-3">
                  {next.title}{" "}
                  <span className="inline-block transition-transform duration-700 ease-expo group-hover:rotate-45">↗</span>
                </p>
              </div>
              <div className="overflow-hidden md:col-span-4">
                <div className="relative aspect-[4/3] w-full transition-transform duration-[1200ms] ease-expo group-hover:scale-105">
                  {next.photos?.[0] ? (
                    <Image
                      src={next.photos[0]}
                      alt=""
                      fill
                      sizes="(min-width: 768px) 30vw, 90vw"
                      unoptimized={!next.photos[0].startsWith("/")}
                      style={next.focus ? { objectPosition: next.focus } : undefined}
                      className="object-cover grayscale transition-[filter] duration-700 group-hover:grayscale-0"
                    />
                  ) : (
                    <ProjectCover project={next} index={nextIndex} className="h-full w-full" sizes="30vw" />
                  )}
                </div>
              </div>
            </div>
          </Link>
        )}
      </main>
      <ContactFooter settings={settings} lang={lang} />
    </>
  );
}

export default function ActivityPage({ params }: PageProps<"/[lang]/activities/[slug]">) {
  return (
    <Suspense fallback={<ProjectDetailSkeleton />}>
      <ActivityContent params={params} />
    </Suspense>
  );
}
