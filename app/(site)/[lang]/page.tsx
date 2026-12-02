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
        <ProjectsSection projects={projects} lang={lang} />
        <CertificationsSection certifications={certifications} lang={lang} />
        <ActivitiesSection activities={activities} lang={lang} />
        <BlogSection posts={posts} lang={lang} />
        <JobMatchSection />
        <EcosystemSection lang={lang} />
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
