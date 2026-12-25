import Link from "next/link";
import type { Post } from "@/lib/posts";
import { Parallax } from "@/components/motion/parallax";
import { ParallaxMedia } from "@/components/motion/parallax-media";
import { Surface } from "@/components/ocean/surface";
import { Bubbles, Caustics, TiltCard } from "@/components/ocean/sea-fx";
import { ProjectCover } from "@/components/projects/project-cover";
import { BlogList } from "@/components/blog/blog-list";
import { BlogHeader } from "@/components/section-headers";
import { EmptyState } from "@/components/empty-state";
import { fmtCount, formatDateFor, getDictionary, localePath, readTimeFor, type Locale } from "@/lib/i18n";

export function BlogSection({ posts, lang = "id" }: { posts: Post[]; lang?: Locale }) {
  const t = getDictionary(lang).blog;
  const [featured, ...rest] = posts;

  return (
    <section id="blog" className="sea-ink relative overflow-hidden py-28 md:py-40">
      <Bubbles count={5} height="100vh" />
      {/* Kanji 書 ("menulis") di latar belakang */}
      <Parallax
        offset={220}
        className="text-outline pointer-events-none absolute -right-[4vw] top-[4%] select-none font-jp text-[46vw] leading-none md:text-[32vw]"
      >
        <span aria-hidden>書</span>
      </Parallax>

      <div className="relative mx-auto max-w-7xl px-6 lg:pl-24">
        <BlogHeader
          label={t.label}
          title={t.title}
          titleJp={t.titleJp}
          countLabel={fmtCount(t.count, posts.length)}
          description={t.description}
        />

        {featured ? (
          <>
        {/* Artikel terbaru */}
        <Surface className="mt-16 md:mt-24">
        <TiltCard max={3} className="rounded-[2.5rem]">
        <Link href={localePath(lang, `/blog/${featured.slug}`)} prefetch className="sea-glass group grid items-center gap-8 rounded-[2.5rem] p-3 md:grid-cols-12 md:gap-10">
          <div className="md:col-span-7">
            <div className="relative overflow-hidden rounded-[2rem]">
              <ParallaxMedia className="aspect-[16/10]">
                <div className="h-full w-full transition-transform duration-[1200ms] ease-expo group-hover:scale-105">
                  <ProjectCover project={featured} index={0} className="h-full w-full" sizes="(min-width: 768px) 55vw, 90vw" />
                </div>
              </ParallaxMedia>
              <Caustics className="opacity-30" />
              <span className="absolute bottom-4 right-4 rounded-full bg-white px-3 py-1 text-xs font-medium">{t.latest}</span>
            </div>
          </div>
          <div className="px-3 pb-4 md:col-span-5 md:pr-7">
            <p className="text-xs text-secondary">
              {featured.category} · {formatDateFor(featured.date, lang)} · {readTimeFor(featured.readTime, lang)}
            </p>
            <h3 className="mt-4 text-3xl font-light leading-tight tracking-[-0.03em] md:text-5xl">{featured.title}</h3>
            <p className="mt-5 leading-relaxed text-secondary">{featured.excerpt}</p>
            <span className="mt-8 inline-flex items-center gap-2 border-b border-primary pb-0.5 text-sm font-medium">
              {t.read} <span aria-hidden className="transition-transform duration-500 ease-expo group-hover:translate-x-1">→</span>
            </span>
          </div>
        </Link>
        </TiltCard>
        </Surface>

        <div className="mt-20 md:mt-28">
          <BlogList posts={rest} startIndex={1} />
        </div>
          </>
        ) : (
          <EmptyState
            kanji="書"
            title={t.empty}
            description={t.emptyDesc}
            className="mt-16 md:mt-24"
          />
        )}
      </div>
    </section>
  );
}
