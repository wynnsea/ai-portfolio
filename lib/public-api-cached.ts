import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/lib/i18n/config";
import {
  getPublicActivities,
  getPublicActivity,
  getPublicCertifications,
  getPublicPost,
  getPublicPosts,
  getPublicProject,
  getPublicProjects,
  getPublicSettings,
} from "@/lib/public-api";

// Pembungkus server-only untuk cache data publik dengan 'use cache'.
// lib/public-api.ts tetap murni karena di-import dinamis oleh komponen client.

export async function getCachedPublicProjects(lang: Locale = "id") {
  "use cache";
  cacheLife("minutes");
  cacheTag("projects");
  return getPublicProjects(lang);
}

export async function getCachedPublicProject(slug: string, lang: Locale = "id") {
  "use cache";
  cacheLife("minutes");
  cacheTag("projects", `project-${slug}`);
  return getPublicProject(slug, lang);
}

export async function getCachedPublicCertifications(lang: Locale = "id") {
  "use cache";
  cacheLife("minutes");
  cacheTag("certifications");
  return getPublicCertifications(lang);
}

export async function getCachedPublicActivities(lang: Locale = "id") {
  "use cache";
  cacheLife("minutes");
  cacheTag("activities");
  return getPublicActivities(lang);
}

export async function getCachedPublicActivity(slug: string, lang: Locale = "id") {
  "use cache";
  cacheLife("minutes");
  cacheTag("activities", `activity-${slug}`);
  return getPublicActivity(slug, lang);
}

export async function getCachedPublicPosts(lang: Locale = "id") {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts");
  return getPublicPosts(lang);
}

export async function getCachedPublicPost(slug: string, lang: Locale = "id") {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts", `post-${slug}`);
  return getPublicPost(slug, lang);
}

export async function getCachedPublicSettings(lang: Locale = "id") {
  "use cache";
  cacheLife("minutes");
  cacheTag("settings");
  return getPublicSettings(lang);
}
