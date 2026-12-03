// Data publik website, dibaca langsung dari Supabase.
// Nama fungsi dan bentuk hasil sengaja sama dengan versi Laravel sebelumnya,
// jadi halaman dan komponen yang memakainya tidak perlu diubah.
// Yang boleh dibaca (mis. hanya proyek berstatus Terbit) diatur oleh RLS di database.
import { activitySlug, type Activity } from "@/lib/activities";
import type { Certification } from "@/lib/certifications";
import type { Post, PostBlock } from "@/lib/posts";
import { resolveProjectScope, resolveProjectStage, type CoverTone, type Project, type ProjectScope, type ProjectStage } from "@/lib/projects";
import { getPublicClient } from "@/lib/supabase/client";
import { localizeRow, type I18nColumn, type TranslatableTable } from "@/lib/i18n/content";
import type { Locale } from "@/lib/i18n/config";

export type SiteSettings = {
  brand: string;
  name: string;
  nameJp: string | null;
  role: string;
  description: string;
  location: string;
  email: string;
  photoUrl: string | null;
  cvUrl: string | null;
  availability: { open: boolean; label: string | null; detail: string | null };
  socials: { label: string; href: string }[];
  features: { chatbot: boolean; preloader: boolean };
};

// ---------------------------------------------------------------------------
// Bentuk baris di database (snake_case) → tipe yang dipakai komponen (camelCase)
// ---------------------------------------------------------------------------

type ProjectRow = {
  // Terjemahan en/ja (migration content_i18n; bisa belum ada kalau migration belum dijalankan)
  i18n?: I18nColumn;
  slug: string;
  title: string;
  title_jp: string;
  kanji: string;
  tone: CoverTone;
  // Kolom scope & stage dari migration (bisa belum ada kalau migration belum dijalankan)
  scope?: ProjectScope | null;
  stage?: ProjectStage | null;
  category: string;
  year: string;
  role: string;
  duration: string;
  summary: string;
  overview: string;
  challenge: string;
  approach: string[];
  results: Project["results"];
  stack: string[];
  links: Project["links"];
  cover_url: string | null;
  // Kolom gallery dari migration project_gallery (bisa belum ada kalau migration belum dijalankan)
  gallery?: string[] | null;
};

type CertificationRow = {
  // Terjemahan en/ja (migration content_i18n; bisa belum ada kalau migration belum dijalankan)
  i18n?: I18nColumn;
  title: string;
  title_jp: string;
  kanji: string;
  tone: CoverTone;
  category: string;
  issuer: string;
  year: string | null;
  score: string | null;
  note: string | null;
  credential_url: string | null;
  cover_url: string | null;
};

type ActivityRow = {
  // Kolom slug dari migration activity_slug (bisa belum ada kalau migration belum dijalankan)
  slug?: string | null;
  // Terjemahan en/ja (migration content_i18n; bisa belum ada kalau migration belum dijalankan)
  i18n?: I18nColumn;
  title: string;
  role: string;
  organizer: string;
  year: string | null;
  description: string;
  title_jp: string;
  kanji: string;
  tone: CoverTone;
  category: string;
  photos: string[];
  focus: string | null;
};

type PostRow = {
  // Terjemahan en/ja (migration content_i18n; bisa belum ada kalau migration belum dijalankan)
  i18n?: I18nColumn;
  slug: string;
  title: string;
  title_jp: string;
  kanji: string;
  tone: CoverTone;
  category: string;
  date: string;
  read_time: string;
  excerpt: string;
  content: PostBlock[] | null;
  cover_url: string | null;
  // Kolom SEO dari migration blog_agent (bisa belum ada kalau migration belum dijalankan)
  seo_title?: string | null;
  meta_description?: string | null;
  keywords?: string[] | null;
};

type SettingsRow = {
  // Terjemahan en/ja (migration content_i18n; bisa belum ada kalau migration belum dijalankan)
  i18n?: I18nColumn;
  brand: string;
  name: string;
  name_jp: string | null;
  role: string;
  description: string;
  location: string;
  email: string;
  photo_url: string | null;
  cv_url: string | null;
  availability: SiteSettings["availability"];
  socials: SiteSettings["socials"];
  features: SiteSettings["features"];
};

const DEFAULT_PROJECT_GALLERIES: Record<string, string[]> = {
  "minori-ai-rcr": [
    "/images/projects/minori-ai-rcr-asisten.webp",
    "/images/projects/minori-ai-rcr-grading.webp",
  ],
  "wynnsea-agent": [
    "/images/projects/wynnsea-agent-chat.webp",
    "/images/projects/wynnsea-agent-diff.webp",
  ],
  "wynnsea-smart-home": [
    "/images/projects/smart-home-stats.webp",
    "/images/projects/smart-home-control.webp",
  ],
  "study-buddy": [
    "/images/projects/study-buddy-tutor.webp",
    "/images/projects/study-buddy-focus.webp",
  ],
  "warga-digital": [
    "/images/projects/warga-digital-warga.webp",
    "/images/projects/warga-digital-surat.webp",
  ],
};

const toProject = (r: ProjectRow): Project => ({
  slug: r.slug,
  title: r.title,
  titleJp: r.title_jp,
  kanji: r.kanji,
  tone: r.tone,
  scope: resolveProjectScope(r.slug, r.scope),
  stage: resolveProjectStage(r.slug, r.stage),
  category: r.category,
  year: r.year,
  role: r.role,
  duration: r.duration,
  summary: r.summary,
  overview: r.overview,
  challenge: r.challenge,
  approach: r.approach ?? [],
  results: r.results ?? [],
  stack: r.stack ?? [],
  links: r.links ?? {},
  cover: r.cover_url ?? (r.slug === "minori-ai-rcr" ? "/images/projects/minori-ai-rcr.webp" : undefined),
  gallery: r.gallery?.length ? r.gallery : (DEFAULT_PROJECT_GALLERIES[r.slug] ?? []),
});

const toCertification = (r: CertificationRow): Certification => ({
  title: r.title,
  titleJp: r.title_jp,
  kanji: r.kanji,
  tone: r.tone,
  category: r.category,
  issuer: r.issuer,
  year: r.year ?? undefined,
  score: r.score ?? undefined,
  note: r.note ?? undefined,
  credentialUrl: r.credential_url ?? undefined,
  cover: r.cover_url ?? undefined,
});

/** `slugSource`: baris asli (bahasa Indonesia), supaya slug sama di semua bahasa */
const toActivity = (r: ActivityRow, slugSource: ActivityRow = r): Activity => ({
  slug: activitySlug(slugSource),
  title: r.title,
  role: r.role,
  organizer: r.organizer,
  year: r.year ?? undefined,
  description: r.description,
  titleJp: r.title_jp,
  kanji: r.kanji,
  tone: r.tone,
  category: r.category,
  photos: r.photos?.length ? r.photos : undefined,
  focus: r.focus ?? undefined,
});

const toPost = (r: PostRow): Post => ({
  slug: r.slug,
  title: r.title,
  titleJp: r.title_jp,
  kanji: r.kanji,
  tone: r.tone,
  category: r.category,
  date: r.date,
  readTime: r.read_time,
  excerpt: r.excerpt,
  content: r.content ?? [],
  cover: r.cover_url ?? undefined,
  seoTitle: r.seo_title || undefined,
  metaDescription: r.meta_description || undefined,
  keywords: r.keywords?.length ? r.keywords : undefined,
});

const toSettings = (r: SettingsRow): SiteSettings => ({
  brand: r.brand,
  name: r.name,
  nameJp: r.name_jp,
  role: r.role,
  description: r.description,
  location: r.location,
  email: r.email,
  photoUrl: r.photo_url,
  cvUrl: r.cv_url,
  availability: r.availability,
  socials: r.socials ?? [],
  features: r.features,
});

function fail(what: string, error: { message: string }): never {
  throw new Error(`Gagal memuat ${what} dari Supabase: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Fungsi publik
// `lang`: bahasa tampilan. Selain "id", kolom yang sudah diterjemahkan ditimpa dari kolom i18n.
// ---------------------------------------------------------------------------

const loc = <T extends { i18n?: I18nColumn }>(table: TranslatableTable, lang: Locale) => (row: T) => localizeRow(row, table, lang);

export async function getPublicProjects(lang: Locale = "id"): Promise<Project[]> {
  const { data, error } = await getPublicClient().from("projects").select("*").order("id");
  if (error) fail("proyek", error);
  return (data as ProjectRow[]).map(loc<ProjectRow>("projects", lang)).map(toProject);
}

export async function getPublicProject(slug: string, lang: Locale = "id"): Promise<Project | null> {
  const { data, error } = await getPublicClient().from("projects").select("*").eq("slug", slug).maybeSingle();
  if (error) fail("proyek", error);
  return data ? toProject(localizeRow(data as ProjectRow, "projects", lang)) : null;
}

export async function getPublicCertifications(lang: Locale = "id"): Promise<Certification[]> {
  const { data, error } = await getPublicClient().from("certifications").select("*").order("id");
  if (error) fail("sertifikasi", error);
  return (data as CertificationRow[]).map(loc<CertificationRow>("certifications", lang)).map(toCertification);
}

export async function getPublicActivities(lang: Locale = "id"): Promise<Activity[]> {
  const { data, error } = await getPublicClient().from("activities").select("*").order("id");
  if (error) fail("kegiatan", error);
  return (data as ActivityRow[]).map((row) => toActivity(localizeRow(row, "activities", lang), row));
}

export async function getPublicActivity(slug: string, lang: Locale = "id"): Promise<Activity | null> {
  // Tabel kecil: ambil semua lalu cari, supaya tetap jalan walau kolom slug belum ada
  const all = await getPublicActivities(lang);
  return all.find((a) => a.slug === slug) ?? null;
}

export async function getPublicPosts(lang: Locale = "id"): Promise<Post[]> {
  const { data, error } = await getPublicClient().from("posts").select("*").order("date", { ascending: false });
  if (error) fail("artikel", error);
  return (data as PostRow[]).map(loc<PostRow>("posts", lang)).map(toPost);
}

export async function getPublicPost(slug: string, lang: Locale = "id"): Promise<Post | null> {
  const { data, error } = await getPublicClient().from("posts").select("*").eq("slug", slug).maybeSingle();
  if (error) fail("artikel", error);
  return data ? toPost(localizeRow(data as PostRow, "posts", lang)) : null;
}

export async function getPublicSettings(lang: Locale = "id"): Promise<SiteSettings> {
  const { data, error } = await getPublicClient().from("settings").select("*").eq("id", 1).single();
  if (error) fail("pengaturan", error);
  return toSettings(localizeRow(data as SettingsRow, "settings", lang));
}
