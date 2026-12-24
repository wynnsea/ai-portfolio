import { AutoTranslate } from "@/components/auto-translate";
import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCachedPublicActivities, getCachedPublicSettings } from "@/lib/public-api-cached";
import { activitySlug, type Activity } from "@/lib/activities";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import { ProjectCover } from "@/components/projects/project-cover";
import { GlassFrame } from "@/components/ocean/porthole";
import { RippleTitle } from "@/components/ocean/ripple-title";
import { Bubbles } from "@/components/ocean/sea-fx";
import { ContactFooter } from "@/components/contact-footer";
import { GallerySkeleton } from "@/components/page-skeleton";
import { fmt, getDictionary, hasLocale, localeMeta, localePath, type Locale } from "@/lib/i18n";
import { languageAlternates } from "@/lib/i18n/seo";

/*
 * Galeri kegiatan: semua foto dari semua kegiatan dalam kolase (masonry) di tengah kawanan ikan. Foto berona air dan
 * jernih saat di-hover, hanyut dengan kecepatan berbeda, dengan label kaca di pojok kiri bawah.
 * Klik foto = halaman detail kegiatannya.
 * Alurnya: beranda (#activities) → galeri ini → /activities/<slug>.
 */

export async function generateMetadata({ params }: PageProps<"/[lang]/activities">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang).activities;
  return {
    title: t.galleryTitleMeta,
    description: t.galleryDesc,
    alternates: { canonical: localePath(lang, "/activities"), languages: languageAlternates("/activities") },
    openGraph: { locale: localeMeta[lang].og, title: t.galleryTitleMeta, description: t.galleryDesc, url: localePath(lang, "/activities") },
  };
}

// Variasi rasio foto supaya kolase terasa dikurasi, bukan grid seragam
const SHAPES = ["aspect-[4/5]", "aspect-[3/2]", "aspect-square", "aspect-[3/4]", "aspect-[4/3]", "aspect-[5/6]"];
// Jarak hanyut tiap foto saat digulir (px): kecil supaya kolom tidak saling menabrak
const DRIFT = [14, -16, 20, -10];

type Tile = { activity: Activity; activityIndex: number; src?: string; photoIndex: number };

function GalleryTile({ tile, n, lang }: { tile: Tile; n: number; lang: Locale }) {
  const { activity, src, photoIndex } = tile;
  const slug = activitySlug(activity);
  const shape = SHAPES[n % SHAPES.length];
  return (
    <div className="mb-9 break-inside-avoid md:mb-11">
      <Parallax offset={DRIFT[n % DRIFT.length]}>
        <Reveal delay={(n % 3) * 0.06}>
          <Link href={localePath(lang, `/activities/${slug}`)} id={photoIndex === 0 ? slug : undefined} className="group relative block scroll-mt-28 pb-6">
            <GlassFrame tint className={shape}>
              {src ? (
                <Image
                  src={src}
                  alt={`${activity.title} ${photoIndex + 1}`}
                  fill
                  // Kotak tegak memotong foto mendatar: lebar gambar yang dibutuhkan ±1,8× lebar kotaknya
                  sizes="(min-width: 1024px) 55vw, (min-width: 640px) 80vw, 120vw"
                  unoptimized={!src.startsWith("/")}
                  style={photoIndex === 0 && activity.focus ? { objectPosition: activity.focus } : undefined}
                  className="object-cover saturate-[0.55] transition-[filter,scale] duration-[1200ms] ease-expo group-hover:scale-[1.05] group-hover:saturate-100"
                />
              ) : (
                <ProjectCover project={activity} index={tile.activityIndex} className="h-full w-full" sizes="30vw" />
              )}
            </GlassFrame>
            {/* Label kaca yang menumpang di tepi bawah foto */}
            <div className="absolute bottom-0 left-5 max-w-[calc(100%-2.5rem)] rounded-2xl bg-white px-4 py-3 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)] ring-1 ring-line transition-transform duration-700 ease-expo group-hover:-translate-y-1.5 md:px-5">
              <p className="flex items-center gap-3 font-sans text-sm font-medium text-primary">
                <span className="truncate">{activity.title}</span>
                <span aria-hidden className="text-accent transition-transform duration-500 ease-expo group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  ↗
                </span>
              </p>
              <p className="mt-0.5 truncate text-[11px] text-secondary">{[activity.organizer, activity.year].filter(Boolean).join(" · ")}</p>
            </div>
          </Link>
        </Reveal>
      </Parallax>
    </div>
  );
}

async function GalleryContent({ params }: { params: PageProps<"/[lang]/activities">["params"] }) {
  const { lang: rawLang } = await params;
  if (!hasLocale(rawLang)) notFound();
  const lang: Locale = rawLang;
  const t = getDictionary(lang).activities;
  const [activities, settings] = await Promise.all([getCachedPublicActivities(lang), getCachedPublicSettings(lang)]);

  // Satu kotak per foto; kegiatan tanpa foto tetap tampil dengan cover kanji
  const tiles: Tile[] = activities.flatMap((activity, activityIndex) =>
    activity.photos?.length
      ? activity.photos.map((src, photoIndex) => ({ activity, activityIndex, src, photoIndex }))
      : [{ activity, activityIndex, photoIndex: 0 }],
  );
  const photoCount = activities.reduce((sum, a) => sum + (a.photos?.length ?? 0), 0);

  return (
    <>
      <main className="sea-ink relative overflow-hidden pb-24 pt-32 md:pb-32 md:pt-40">
        <Bubbles height="110vh" />
        {/* Kanji 活動 ("kegiatan") di latar belakang */}
        <Parallax
          offset={180}
          className="text-outline pointer-events-none absolute -right-[4vw] top-[2%] select-none font-jp text-[44vw] leading-none md:text-[30vw]"
        >
          <span aria-hidden>活動</span>
        </Parallax>

        <div className="relative mx-auto max-w-7xl px-6 lg:pl-24">
          <div className="gap-6 sm:columns-2 md:gap-8 lg:columns-3">
            {/* Kotak pembuka di kolom pertama, seperti judul pada kolase */}
            <div className="mb-10 break-inside-avoid pr-2 md:mb-14">
              <Reveal>
                <p className="text-xs uppercase tracking-[0.25em] text-secondary">{t.galleryLabel}</p>
              </Reveal>
              <RippleTitle className="mt-6 text-[clamp(2.8rem,4.4vw,4.2rem)] leading-[0.98]">
                {t.galleryTitle1}
                <br />
                <span className={lang === "ja" ? "" : "italic"}>{t.galleryTitle2}</span>
              </RippleTitle>
              <Reveal delay={0.2}>
                <p className="mt-6 max-w-sm text-sm leading-relaxed text-secondary">{t.galleryDesc}</p>
                <p className="mt-4 text-xs uppercase tracking-[0.2em] text-accent">
                  {fmt(t.galleryMeta, { events: activities.length, photos: photoCount })}
                </p>
                <div className="mt-8 flex flex-wrap gap-3 font-sans">
                  <Link
                    href={localePath(lang, "/#activities")}
                    className="rounded-full bg-white px-5 py-2.5 text-sm text-primary ring-1 ring-line transition-colors hover:bg-primary hover:text-white"
                  >
                    ← {t.backHome}
                  </Link>
                  <Link
                    href={localePath(lang, "/#contact")}
                    className="rounded-full bg-primary px-5 py-2.5 text-sm text-white transition-opacity hover:opacity-90"
                  >
                    {getDictionary(lang).nav.contact}
                  </Link>
                </div>
              </Reveal>
            </div>

            {tiles.map((tile, n) => (
              <GalleryTile key={`${activitySlug(tile.activity)}-${tile.photoIndex}`} tile={tile} n={n} lang={lang} />
            ))}
          </div>
        </div>
      </main>
      <ContactFooter settings={settings} lang={lang} />
    </>
  );
}

export default function ActivitiesGalleryPage({ params }: PageProps<"/[lang]/activities">) {
  return (
    <>
      <Suspense fallback={<GallerySkeleton />}>
        <GalleryContent params={params} />
      </Suspense>
      <Suspense fallback={null}>
        <AutoTranslate />
      </Suspense>
    </>
  );
}
