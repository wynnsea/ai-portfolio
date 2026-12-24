import type { Certification } from "@/lib/certifications";
import { Parallax } from "@/components/motion/parallax";
import { CertRow } from "@/components/certifications/cert-card";
import { CertificationsHeader } from "@/components/section-headers";
import { EmptyState } from "@/components/empty-state";
import { getDictionary, type Locale } from "@/lib/i18n";

export function CertificationsSection({ certifications: rows, lang = "id" }: { certifications: Certification[]; lang?: Locale }) {
  const t = getDictionary(lang).certifications;
  // Nilai kategori di database dipakai filter admin, jadi hanya tampilannya yang mengikuti bahasa halaman
  const certifications = rows.map((c) => ({ ...c, category: t.categories[c.category] ?? c.category }));
  return (
    // overflow-clip (bukan overflow-hidden) supaya header di kolom kiri bisa sticky
    <section id="certifications" className="sea-ink relative overflow-clip py-28 md:py-40">
      {/* Kanji 資格 ("kualifikasi") di latar belakang */}
      <Parallax
        offset={200}
        className="text-outline pointer-events-none absolute -right-[4vw] top-[6%] select-none font-jp text-[40vw] leading-none md:text-[28vw]"
      >
        <span aria-hidden>資格</span>
      </Parallax>

      {/* Dua kolom: kiri judul yang menempel saat discroll, kanan daftar sertifikat */}
      <div className="relative mx-auto grid max-w-7xl gap-14 px-6 lg:grid-cols-12 lg:gap-16 lg:pl-24">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-32">
            <CertificationsHeader
              label={t.label}
              title={t.title}
              count={certifications.length}
              description={t.description}
              ring={t.ring}
              categories={[...new Set(certifications.map((c) => c.category).filter(Boolean))]}
            />
          </div>
        </div>

        <div className="lg:col-span-7">
          {certifications.length === 0 ? (
            <EmptyState kanji="資" title={t.empty} />
          ) : (
            <ol className="space-y-5">
              {certifications.map((cert, i) => (
                <CertRow key={cert.title} cert={cert} index={i} />
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
