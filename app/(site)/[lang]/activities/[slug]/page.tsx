import { AutoTranslate } from "@/components/auto-translate";
import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getCachedPublicActivities, getCachedPublicActivity, getCachedPublicSettings } from "@/lib/public-api-cached";
import { activitySlug } from "@/lib/activities";
import { Parallax } from "@/components/motion/parallax";
import { ParallaxMedia } from "@/components/motion/parallax-media";
import { Reveal } from "@/components/motion/reveal";
import { ProjectCover } from "@/components/projects/project-cover";
import { ActivityGallery } from "@/components/activities/activity-gallery";
import { DetailNav, MetaPanel, NextDive, SectionLabel } from "@/components/detail-parts";
import { Iris } from "@/components/ocean/iris";
import { Porthole } from "@/components/ocean/porthole";
import { RippleTitle } from "@/components/ocean/ripple-title";
import { Bubbles } from "@/components/ocean/sea-fx";
import { ContactFooter } from "@/components/contact-footer";
import { ProjectDetailSkeleton } from "@/components/page-skeleton";
import { fmt, getDictionary, hasLocale, localeMeta, localePath, type Locale } from "@/lib/i18n";
import { languageAlternates } from "@/lib/i18n/seo";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/activities/[slug]">): Promise<Metadata> {
  const { slug, lang } = await params;
  if (!hasLocale(lang)) return {};
  const activity = await getCachedPublicActivity(slug, lang);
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

// Isi halaman bergantung pada URL (`params`), jadi dirender di dalam <Suspense>.
async function ActivityContent({ params }: { params: PageProps<"/[lang]/activities/[slug]">["params"] }) {
  const { slug, lang: rawLang } = await params;
  if (!hasLocale(rawLang)) notFound();
  const lang: Locale = rawLang;
  const t = getDictionary(lang).activities;

  const [activities, settings] = await Promise.all([getCachedPublicActivities(lang), getCachedPublicSettings(lang)]);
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
  ].flatMap((m) => (m.value ? [{ label: m.label, value: m.value }] : []));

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
            <span aria-hidden>{activity.kanji}</span>
          </Parallax>

          <div className="relative mx-auto max-w-7xl px-6 lg:pl-24">
            <DetailNav href={localePath(lang, "/activities")} back={t.all}>
              {fmt(t.counter, { n: String(index + 1).padStart(2, "0"), total: String(activities.length).padStart(2, "0") })}
            </DetailNav>

            <Reveal delay={0.1} className="mt-14 flex flex-wrap items-center gap-3 md:mt-20">
              {activity.titleJp && <p className="font-jp text-lg text-accent">{activity.titleJp}</p>}
              {activity.category && (
                <span className="rounded-full bg-tertiary px-3 py-1 text-xs font-medium text-primary ring-1 ring-line">{activity.category}</span>
              )}
            </Reveal>
            <RippleTitle className="mt-3 text-balance text-[clamp(3rem,10vw,8.5rem)] leading-[0.94]">{activity.title}</RippleTitle>

            {activity.description && (
              <Reveal delay={0.2}>
                <p className="mt-8 max-w-3xl text-xl leading-snug tracking-tight md:text-3xl">{activity.description}</p>
              </Reveal>
            )}

            {meta.length > 0 && (
              <Reveal delay={0.3} className="mt-12 md:mt-14">
                <MetaPanel items={meta} />
              </Reveal>
            )}
          </div>
        </section>

        {/* Tanpa foto: cover kanji. Kalau ada foto, langsung tampil utuh di Dokumentasi (tidak dipotong) */}
        {!cover && (
          <Iris className="relative mx-auto max-w-7xl px-6 pb-24 lg:pl-24">
            <Porthole>
              <ParallaxMedia className="h-[48svh] md:h-[64svh]">
                <ProjectCover project={activity} index={index} variant={0} className="h-full w-full" sizes="95vw" priority />
              </ParallaxMedia>
            </Porthole>
          </Iris>
        )}

        {/* Dokumentasi: semua foto utuh */}
        {photos.length > 0 && (
          <section className="relative mx-auto max-w-7xl px-6 pb-24 md:pb-32 lg:pl-24">
            <Reveal className="mb-10">
              <div className="flex items-end justify-between gap-6 pb-4">
                <SectionLabel>{t.gallery}</SectionLabel>
                {photos.length > 1 && <span className="text-xs text-secondary">{fmt(t.photos, { n: photos.length })}</span>}
              </div>
              <span aria-hidden className="tide" />
            </Reveal>
            <ActivityGallery activity={activity} index={index} />
          </section>
        )}

        {/* Kegiatan berikutnya */}
        {next && (
          <NextDive href={localePath(lang, `/activities/${activitySlug(next)}`)} label={t.next} title={next.title}>
            {next.photos?.[0] ? (
              <Image
                src={next.photos[0]}
                alt=""
                fill
                sizes="(min-width: 768px) 38vw, 90vw"
                unoptimized={!next.photos[0].startsWith("/")}
                style={next.focus ? { objectPosition: next.focus } : undefined}
                className="object-cover saturate-[0.55] transition-[filter] duration-700 group-hover:saturate-100"
              />
            ) : (
              <ProjectCover project={next} index={nextIndex} className="h-full w-full" sizes="38vw" />
            )}
          </NextDive>
        )}
      </main>
      <ContactFooter settings={settings} lang={lang} />
    </>
  );
}

export default function ActivityPage({ params }: PageProps<"/[lang]/activities/[slug]">) {
  return (
    <>
      <Suspense fallback={<ProjectDetailSkeleton />}>
        <ActivityContent params={params} />
      </Suspense>
      <Suspense fallback={null}>
        <AutoTranslate />
      </Suspense>
    </>
  );
}
