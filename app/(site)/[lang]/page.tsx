import { AutoTranslate } from "@/components/auto-translate";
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
import {
  getCachedPublicActivities,
  getCachedPublicCertifications,
  getCachedPublicPosts,
  getCachedPublicProjects,
  getCachedPublicSettings,
} from "@/lib/public-api-cached";
import { hasLocale, type Locale } from "@/lib/i18n/config";
import { notFound } from "next/navigation";

async function HomeContent({ params }: { params: PageProps<"/[lang]">["params"] }) {
  const { lang: rawLang } = await params;
  if (!hasLocale(rawLang)) notFound();
  const lang: Locale = rawLang;
  const [projects, certifications, activities, posts, settings] = await Promise.all([
    getCachedPublicProjects(lang),
    getCachedPublicCertifications(lang),
    getCachedPublicActivities(lang),
    getCachedPublicPosts(lang),
    getCachedPublicSettings(lang),
  ]);

  return (
    <>
      <main>
        <Hero
          settings={settings}
          projectCount={projects.length}
          certificationCount={certifications.length}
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

export default function Home({ params }: PageProps<"/[lang]">) {
  return (
    <>
      <Suspense fallback={<div className="min-h-svh" />}>
        <HomeContent params={params} />
      </Suspense>
      <Suspense fallback={null}>
        <AutoTranslate />
      </Suspense>
    </>
  );
}
