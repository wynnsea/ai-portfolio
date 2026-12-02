import type { Certification } from "@/lib/certifications";
import { Parallax } from "@/components/motion/parallax";
import { CertCard } from "@/components/certifications/cert-card";
import { Wave } from "@/components/wave";
import { CertificationsHeader } from "@/components/section-headers";
import { EmptyState } from "@/components/empty-state";
import { getDictionary, type Locale } from "@/lib/i18n";

export function CertificationsSection({ certifications, lang = "id" }: { certifications: Certification[]; lang?: Locale }) {
  const t = getDictionary(lang).certifications;
  return (
    <section id="certifications" className="relative overflow-hidden bg-tertiary py-28 md:py-40">
      <Wave from="white" />
      {/* Kanji 資格 ("kualifikasi") di latar belakang */}
      <Parallax
        offset={200}
        className="text-outline pointer-events-none absolute -right-[4vw] top-[6%] select-none font-jp text-[40vw] leading-none md:text-[28vw]"
      >
        <span aria-hidden>資格</span>
      </Parallax>

      <div className="relative mx-auto max-w-7xl px-6 lg:pl-24">
        <CertificationsHeader
          label={t.label}
          title={t.title}
          count={certifications.length}
          description={t.description}
          ring={t.ring}
          unit={t.unit}
        />

        {certifications.length === 0 ? (
          <EmptyState kanji="資" title={t.empty} className="mt-16 md:mt-24" />
        ) : (
        <div className="mt-16 grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-8 md:mt-24 lg:grid-cols-4 lg:pb-4">
          {certifications.map((cert, i) => (
            <CertCard key={cert.title} cert={cert} index={i} />
          ))}
        </div>
        )}
      </div>
    </section>
  );
}
