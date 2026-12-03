import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getPublicActivities, getPublicPosts, getPublicProjects } from "@/lib/public-api";
import { activitySlug } from "@/lib/activities";
import { siteUrl } from "@/lib/site-url";
import { languageAlternates } from "@/lib/i18n/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();

  const [projects, posts, activities] = await Promise.all([getPublicProjects(), getPublicPosts(), getPublicActivities()]);
  const base = siteUrl.toString().replace(/\/$/, "");
  const abs = (path: string) => `${base}${path === "/" ? "" : path}` || base;

  // Satu entri per halaman (versi Indonesia), dengan versi /en dan /ja sebagai alternatif hreflang
  const entry = (path: string, changeFrequency: "weekly" | "monthly", priority: number) => ({
    url: abs(path),
    changeFrequency,
    priority,
    alternates: {
      languages: Object.fromEntries(Object.entries(languageAlternates(path)).map(([lang, p]) => [lang, abs(p)])),
    },
  });

  return [
    entry("/", "weekly", 1),
    ...projects.map((project) => entry(`/projects/${encodeURIComponent(project.slug)}`, "monthly", 0.8)),
    ...posts.map((post) => entry(`/blog/${encodeURIComponent(post.slug)}`, "monthly", 0.7)),
    entry("/activities", "monthly", 0.6),
    ...activities.map((activity) => entry(`/activities/${encodeURIComponent(activitySlug(activity))}`, "monthly", 0.6)),
  ];
}
