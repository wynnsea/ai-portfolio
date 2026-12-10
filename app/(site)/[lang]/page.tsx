import { after, connection } from "next/server";
import { ensureTranslations } from "@/lib/i18n/auto-translate";
import { Suspense } from "react";
import { Hero } from "@/components/hero";
import { Statement } from "@/components/statement";
import { AboutSection } from "@/components/about-section";
import { ProjectsSection } from "@/components/projects/projects-section";
import { CertificationsSection } from "@/components/certifications/certifications-section";
import { ActivitiesSection } from "@/components/activities/activities-section";
import { BlogSection } from "@/components/blog/blog-section";
import { JobMatchSection } from "@/components/ai/job-match-section";
import { EcosystemSection } from "@/components/ecosystem-section";
import { ContactFooter } from "@/components/contact-footer";
import { getPublicActivities, getPublicCertifications, getPublicPosts, getPublicProjects, getPublicSettings } from "@/lib/public-api";
import { hasLocale, type Locale } from "@/lib/i18n/config";
import { notFound } from "next/navigation";

async function HomeContent({ lang }: { lang: Locale }) {
  // Konten yang belum punya terjemahan EN/JA diterjemahkan di belakang layar setelah halaman terkirim.
  // connection() dulu: saat prerender (build/cek dev) baris ini tidak pernah lewat, jadi Date.now() di
  // ensureTranslations hanya berjalan saat melayani pengunjung (error "blocking-prerender-current-time").
  await connection();
  after(ensureTranslations);
  const [projects, certifications, activities, posts, settings] = await Promise.all([
    getPublicProjects(lang),
    getPublicCertifications(lang),
    getPublicActivities(lang),
    getPublicPosts(lang),
    getPublicSettings(lang),
  ]);

  return (
    <>
      <main>
        <Hero
          settings={settings}
          projectCount={projects.length}
          certificationCount={certifications.length}
          covers={projects.filter((p) => p.cover).map((p) => ({ src: p.cover!, title: p.title }))}
        />
        <Statement />
        <AboutSection settings={settings} lang={lang} />
        {/* Urutan: siapa saya → karya & produk → bukti (sertifikat) → alat untuk rekruter → kegiatan & tulisan */}
        <ProjectsSection projects={projects} lang={lang} />
        <EcosystemSection lang={lang} />
        <CertificationsSection certifications={certifications} lang={lang} />
        <JobMatchSection />
        <ActivitiesSection activities={activities} lang={lang} />
        <BlogSection posts={posts} lang={lang} />
      </main>
      <ContactFooter settings={settings} lang={lang} />
    </>
  );
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <Suspense fallback={null}>
      <HomeContent lang={lang} />
    </Suspense>
  );
}
