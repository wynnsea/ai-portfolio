import { after, connection } from "next/server";
import { ensureTranslations } from "@/lib/i18n/auto-translate";
import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicActivities, getPublicSettings } from "@/lib/public-api";
import { activitySlug, type Activity } from "@/lib/activities";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import { ProjectCover } from "@/components/projects/project-cover";
import { ContactFooter } from "@/components/contact-footer";
import { fmt, getDictionary, hasLocale, localeMeta, localePath, type Locale } from "@/lib/i18n";
import { languageAlternates } from "@/lib/i18n/seo";

/*
 * Galeri kegiatan: semua foto dari semua kegiatan dalam kolase hitam-putih (masonry),
 * dengan label putih di pojok kiri bawah tiap foto. Klik foto = halaman detail kegiatannya.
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

type Tile = { activity: Activity; activityIndex: number; src?: string; photoIndex: number };

function GalleryTile({ tile, n, lang }: { tile: Tile; n: number; lang: Locale }) {
  const { activity, src, photoIndex } = tile;
  const slug = activitySlug(activity);
  const shape = SHAPES[n % SHAPES.length];
  return (
    <Reveal delay={(n % 3) * 0.06} className="mb-6 break-inside-avoid md:mb-8">
      <Link
        href={localePath(lang, `/activities/${slug}`)}
        id={photoIndex === 0 ? slug : undefined}
        className="group relative block scroll-mt-28 pb-7"
      >
        <div className={`relative overflow-hidden bg-tertiary ${shape}`}>
          {src ? (
            <Image
              src={src}
              alt={`${activity.title} ${photoIndex + 1}`}
              fill
              sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 92vw"
              unoptimized={!src.startsWith("/")}
              style={photoIndex === 0 && activity.focus ? { objectPosition: activity.focus } : undefined}
              className="object-cover grayscale transition-[filter,scale] duration-[1200ms] ease-expo group-hover:scale-[1.04] group-hover:grayscale-0"
            />
          ) : (
            <ProjectCover project={activity} index={tile.activityIndex} className="h-full w-full" sizes="30vw" />
          )}
        </div>
        {/* Label putih yang menumpang di tepi bawah foto */}
        <div className="absolute bottom-0 left-0 max-w-[85%] bg-white px-4 py-3 shadow-[0_18px_40px_-24px_rgba(42,86,119,0.45)] transition-transform duration-700 ease-expo group-hover:-translate-y-1 md:px-5">
          <p className="flex items-center gap-3 font-sans text-sm font-medium text-primary">
            <span className="truncate">{activity.title}</span>
            <span aria-hidden className="text-secondary transition-transform duration-500 ease-expo group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
              ↗
            </span>
          </p>
          <p className="mt-0.5 truncate text-[11px] text-secondary">
            {[activity.organizer, activity.year].filter(Boolean).join(" · ")}
          </p>
        </div>
      </Link>
    </Reveal>
  );
}

async function GalleryContent({ lang }: { lang: Locale }) {
  // Konten yang belum punya terjemahan EN/JA diterjemahkan di belakang layar setelah halaman terkirim.
  // connection() dulu: saat prerender (build/cek dev) baris ini tidak pernah lewat, jadi Date.now() di
  // ensureTranslations hanya berjalan saat melayani pengunjung (error "blocking-prerender-current-time").
  await connection();
  after(ensureTranslations);
  const t = getDictionary(lang).activities;
  const [activities, settings] = await Promise.all([getPublicActivities(lang), getPublicSettings(lang)]);

  // Satu kotak per foto; kegiatan tanpa foto tetap tampil dengan cover kanji
  const tiles: Tile[] = activities.flatMap((activity, activityIndex) =>
    activity.photos?.length
      ? activity.photos.map((src, photoIndex) => ({ activity, activityIndex, src, photoIndex }))
      : [{ activity, activityIndex, photoIndex: 0 }],
  );
  const photoCount = activities.reduce((sum, a) => sum + (a.photos?.length ?? 0), 0);

  return (
    <>
      <main className="relative overflow-hidden bg-white pb-28 pt-32 md:pb-40 md:pt-40">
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
              <Reveal delay={0.1}>
                <h1 className="mt-6 text-[clamp(2.8rem,4.4vw,4.2rem)] leading-[0.95] text-primary">
                  {t.galleryTitle1}
                  <br />
                  <span className={lang === "ja" ? "" : "italic"}>{t.galleryTitle2}</span>
                </h1>
              </Reveal>
              <Reveal delay={0.2}>
                <p className="mt-6 max-w-sm text-sm leading-relaxed text-secondary">{t.galleryDesc}</p>
                <p className="mt-4 text-xs uppercase tracking-[0.2em] text-primary">
                  {fmt(t.galleryMeta, { events: activities.length, photos: photoCount })}
                </p>
                <div className="mt-8 flex flex-wrap gap-3 font-sans">
                  <Link
                    href={localePath(lang, "/#activities")}
                    className="rounded-full bg-white px-5 py-2.5 text-sm text-primary ring-1 ring-line transition-colors hover:bg-tertiary"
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

export default async function ActivitiesGalleryPage({ params }: PageProps<"/[lang]/activities">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <Suspense fallback={<div className="min-h-svh bg-white" />}>
      <GalleryContent lang={lang} />
    </Suspense>
  );
}
