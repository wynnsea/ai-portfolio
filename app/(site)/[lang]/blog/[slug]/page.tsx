import { AutoTranslate } from "@/components/auto-translate";
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { PostBlock } from "@/lib/posts";
import { getCachedPublicPost, getCachedPublicPosts, getCachedPublicSettings } from "@/lib/public-api-cached";
import { Parallax } from "@/components/motion/parallax";
import { ParallaxMedia } from "@/components/motion/parallax-media";
import { Reveal } from "@/components/motion/reveal";
import { ProjectCover } from "@/components/projects/project-cover";
import { ReadingProgress } from "@/components/blog/reading-progress";
import { DetailNav, SectionLabel } from "@/components/detail-parts";
import { Iris } from "@/components/ocean/iris";
import { GlassFrame, Porthole } from "@/components/ocean/porthole";
import { RippleTitle } from "@/components/ocean/ripple-title";
import { Bubbles } from "@/components/ocean/sea-fx";
import { ContactFooter } from "@/components/contact-footer";
import { BlogDetailSkeleton } from "@/components/page-skeleton";
import { TldrBox } from "@/components/ai/tldr-box";
import { formatDateFor, getDictionary, hasLocale, localeMeta, localePath, readTimeFor, type Locale } from "@/lib/i18n";
import { languageAlternates } from "@/lib/i18n/seo";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/blog/[slug]">): Promise<Metadata> {
  const { slug, lang } = await params;
  if (!hasLocale(lang)) return {};
  const post = await getCachedPublicPost(slug, lang);
  if (!post) return {};
  const path = `/blog/${encodeURIComponent(post.slug)}`;

  const image = post.cover || "/opengraph-image";
  const title = post.seoTitle || post.title;
  const description = post.metaDescription || post.excerpt;
  return {
    title,
    description,
    keywords: post.keywords,
    alternates: { canonical: localePath(lang, path), languages: languageAlternates(path) },
    openGraph: {
      type: "article",
      locale: localeMeta[lang].og,
      title,
      description,
      url: localePath(lang, path),
      images: [{ url: image, alt: post.title }],
      publishedTime: post.date,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

function Block({ block }: { block: PostBlock }) {
  switch (block.type) {
    case "h2":
      return (
        <h2 className="pt-8 text-3xl leading-tight md:text-4xl">
          <span aria-hidden className="tide mb-5 max-w-28" />
          {block.text}
        </h2>
      );
    case "quote":
      return (
        <blockquote className="relative my-10 pl-14 font-display text-[1.75rem] leading-snug md:pl-20 md:text-4xl">
          {/* Gelembung ucapan yang naik, pengganti garis kutipan */}
          <span aria-hidden className="air-bubble absolute left-0 top-1 size-9 md:size-12" />
          <span aria-hidden className="air-bubble absolute left-6 top-12 size-4 md:left-8 md:top-16 md:size-5" />
          <span aria-hidden className="air-bubble absolute left-4 top-[4.4rem] size-2.5 md:left-6 md:top-24 md:size-3" />
          {block.text}
        </blockquote>
      );
    case "list":
      return (
        <ul className="space-y-3">
          {block.items.map((item) => (
            <li key={item} className="flex gap-4">
              <span aria-hidden className="bead mt-[0.62em]" />
              {item}
            </li>
          ))}
        </ul>
      );
    case "code":
      return (
        <figure className="overflow-hidden rounded-2xl bg-abyss/80 ring-1 ring-foam/10">
          {block.lang && (
            <figcaption className="border-b border-foam/10 px-5 py-2.5 font-sans text-[11px] uppercase tracking-[0.2em] text-accent">{block.lang}</figcaption>
          )}
          <pre data-lenis-prevent className="overflow-x-auto p-5 text-sm leading-relaxed text-foam/90 md:p-6">
            <code>{block.code}</code>
          </pre>
        </figure>
      );
    default:
      return <p>{block.text}</p>;
  }
}

// Isi halaman bergantung pada URL (`params`), jadi dirender di dalam <Suspense>.
async function PostContent({ params }: { params: PageProps<"/[lang]/blog/[slug]">["params"] }) {
  const { slug, lang: rawLang } = await params;
  if (!hasLocale(rawLang)) notFound();
  const lang: Locale = rawLang;
  const t = getDictionary(lang).blog;
  const [post, posts, settings] = await Promise.all([
    getCachedPublicPost(slug, lang),
    getCachedPublicPosts(lang),
    getCachedPublicSettings(lang),
  ]);
  if (!post) notFound();

  const index = posts.findIndex((p) => p.slug === slug);
  const more = posts.filter((p) => p.slug !== slug).slice(0, 2);

  return (
    <>
      {/* overflow-x-clip (bukan hidden): panel yang hanyut masuk dari samping tidak melebarkan halaman, label sticky tetap jalan */}
      <main className="sea-ink relative overflow-x-clip">
        {/* Header artikel */}
        <section className="relative overflow-hidden pb-12 pt-32 md:pb-16 md:pt-40">
          <Bubbles count={5} height="95vh" />
          <Parallax
            offset={140}
            className="text-outline pointer-events-none absolute -right-[4vw] -top-[2vw] select-none font-jp text-[50vw] leading-none md:text-[32vw]"
          >
            <span aria-hidden>{post.kanji}</span>
          </Parallax>

          <div className="relative mx-auto max-w-4xl px-6 lg:max-w-3xl xl:max-w-4xl">
            <DetailNav href={localePath(lang, "/#blog")} back={t.all}>
              <span className="font-jp">{post.titleJp}</span>
            </DetailNav>

            <Reveal delay={0.1}>
              <p className="mt-14 text-xs uppercase tracking-[0.25em] text-accent md:mt-20">{post.category}</p>
            </Reveal>
            <RippleTitle className="mt-4 text-balance text-[clamp(2.5rem,6.5vw,5rem)] leading-[1.04]">{post.title}</RippleTitle>

            <Reveal delay={0.2} className="mt-9">
              <span aria-hidden className="tide" />
              <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm">
                <span>
                  {t.by} <span className="font-medium">{settings.name}</span>
                </span>
                <time dateTime={post.date} className="text-secondary">
                  {formatDateFor(post.date, lang)}
                </time>
                <span className="text-secondary">{readTimeFor(post.readTime, lang)}</span>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Cover di balik jendela kapal selam */}
        <Iris className="relative mx-auto max-w-7xl px-6 lg:px-24">
          <Porthole>
            <ParallaxMedia className="aspect-[4/3] sm:aspect-[16/9] md:aspect-[21/9]">
              <ProjectCover
                project={post}
                index={index}
                variant={1}
                className="h-full w-full"
                sizes="(min-width: 1280px) 1090px, 95vw"
                priority
                grayscale={false}
              />
            </ParallaxMedia>
          </Porthole>
        </Iris>

        {/* Isi artikel di atas lembar kaca pekat: laut tetap hidup di sekelilingnya tanpa mengganggu bacaan */}
        <article className="sea-sheet relative mx-3 mt-14 rounded-[2rem] px-5 py-10 sm:mx-6 sm:px-10 md:mt-20 md:rounded-[3rem] md:py-20 lg:mx-auto lg:max-w-3xl xl:max-w-4xl">
          <div className="mx-auto max-w-2xl">
            <Reveal>
              <TldrBox slug={post.slug} />
            </Reveal>
            <Reveal>
              <p className="mt-10 text-xl leading-relaxed tracking-tight md:mt-12 md:text-2xl md:leading-[1.55]">{post.excerpt}</p>
            </Reveal>
            <div className="mt-10 space-y-6 text-base leading-[1.85] text-primary/85 md:text-lg md:leading-[1.85]">
              {post.content.map((block, i) => (
                <Reveal key={i}>
                  <Block block={block} />
                </Reveal>
              ))}
            </div>
          </div>
        </article>

        {/* Artikel lain */}
        {more.length > 0 && (
          <section className="relative overflow-hidden py-24 md:py-32">
            <Bubbles count={6} height="100vh" />
            <div className="relative mx-auto max-w-7xl px-6 lg:px-24">
              <Reveal>
                <SectionLabel>{t.alsoRead}</SectionLabel>
              </Reveal>
              <div className="mt-10 grid gap-12 md:grid-cols-2 md:gap-10">
                {more.map((p, i) => (
                  <Parallax key={p.slug} offset={i === 0 ? 30 : -50} className={i === 1 ? "md:mt-24" : ""}>
                    <Reveal delay={i * 0.1}>
                      <Link href={localePath(lang, `/blog/${p.slug}`)} className="group block">
                        <GlassFrame className="aspect-[16/10]">
                          <div className="absolute inset-0 transition-transform duration-[1200ms] ease-expo group-hover:scale-105">
                            <ProjectCover project={p} index={posts.indexOf(p)} className="h-full w-full" sizes="(min-width: 768px) 45vw, 90vw" grayscale={false} />
                          </div>
                        </GlassFrame>
                        <p className="mt-5 px-3 text-xs text-secondary">
                          {p.category} · {formatDateFor(p.date, lang)}
                        </p>
                        <h3 className="mt-2 px-3 text-2xl leading-snug md:text-3xl">{p.title}</h3>
                      </Link>
                    </Reveal>
                  </Parallax>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
      <ContactFooter settings={settings} lang={lang} />
    </>
  );
}

export default function BlogPostPage({ params }: PageProps<"/[lang]/blog/[slug]">) {
  return (
    <>
      <ReadingProgress />
      <Suspense fallback={<BlogDetailSkeleton />}>
        <PostContent params={params} />
      </Suspense>
      <Suspense fallback={null}>
        <AutoTranslate />
      </Suspense>
    </>
  );
}
