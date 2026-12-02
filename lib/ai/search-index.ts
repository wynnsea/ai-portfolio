import type { Project } from "@/lib/projects";
import type { Post } from "@/lib/posts";
import type { SearchItem } from "@/lib/ai/types";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";

/** Index ringan untuk pencarian ⌘K. Dibuat di server lalu dikirim ke client. */
export function buildSearchIndex(projects: Project[] = [], posts: Post[] = [], lang: Locale = "id"): SearchItem[] {
  const sec = getDictionary(lang).search.sections;
  const href = (path: string) => localePath(lang, path);
  return [
    ...projects.map<SearchItem>((p) => ({
      type: "Project",
      title: p.title,
      subtitle: p.summary,
      href: href(`/projects/${p.slug}`),
      keywords: [p.category, p.role, p.stack.join(" "), p.overview, p.titleJp].join(" "),
    })),
    ...posts.map<SearchItem>((p) => ({
      type: "Blog",
      title: p.title,
      subtitle: p.excerpt,
      href: href(`/blog/${p.slug}`),
      keywords: [p.category, p.titleJp, ...p.content.map((b) => ("text" in b ? b.text : ""))].join(" "),
    })),
    { type: "Section", title: sec.about.title, subtitle: sec.about.subtitle, href: href("/#about"), keywords: "about me tentang profil skill keahlian pengalaman kerja pendidikan kuliah takumi" },
    { type: "Section", title: sec.certifications.title, subtitle: sec.certifications.subtitle, href: href("/#certifications"), keywords: "certifications sertifikat sertifikasi toefl itep jlpt n4 bahasa inggris jepang junior web developer bnsp" },
    { type: "Section", title: sec.activities.title, subtitle: sec.activities.subtitle, href: href("/#activities"), keywords: "activities kegiatan aktivitas organisasi fasilitator bunkasai panitia berbagi makrab hima nusantara data center academy microsoft learning factory minori" },
    { type: "Section", title: sec.jobMatch.title, subtitle: sec.jobMatch.subtitle, href: href("/#job-match"), keywords: "recruiter lowongan hire rekrut cocok kandidat" },
    { type: "Section", title: sec.contact.title, subtitle: sec.contact.subtitle, href: href("/#contact"), keywords: "contact kontak hubungi email github linkedin" },
  ];
}
