import { Reveal } from "@/components/motion/reveal";
import type { SiteSettings } from "@/lib/public-api";
import { ContactForm } from "@/components/contact-form";
import { Surface } from "@/components/ocean/surface";
import { Bubbles, Caustics } from "@/components/ocean/sea-fx";
import { getDictionary, type Locale } from "@/lib/i18n";

/**
 * Akhir setiap halaman = dasar laut: tanpa latar sendiri, langsung di atas adegan 3D. Ruang kosong di bawahnya untuk tulisan
 * "Let's talk" yang digores di pasir (Ground.write di components/ocean/seabed.ts).
 */
export function ContactFooter({ settings, lang = "id" }: { settings: SiteSettings; lang?: Locale }) {
  const t = getDictionary(lang).contact;
  return (
    <footer id="contact" className="relative overflow-hidden pb-[44svh] pt-28 text-white md:pb-[42svh] md:pt-40">
      {/* Cahaya hangat lentera dari bawah & gelembung kecil */}
      <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-[radial-gradient(ellipse_60%_60%_at_78%_100%,rgb(255_176_103/0.16),transparent_70%)]" />
      <Bubbles count={6} height="90vh" />

      <div className="relative mx-auto max-w-7xl px-6 lg:pl-24">
        <Reveal>
          <p className="mb-6 flex items-center gap-3 text-xs uppercase tracking-[0.25em] text-accent">
            <span aria-hidden className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-lantern/70 motion-reduce:animate-none" />
              <span className="relative inline-flex size-2 rounded-full bg-lantern shadow-[0_0_12px_var(--color-lantern)]" />
            </span>
            {t.label}
          </p>
        </Reveal>

        <div className="grid gap-12 lg:grid-cols-12 lg:items-start lg:gap-16">
          {/* Kolom Kiri: Headline & Info Kontak */}
          <div className="lg:col-span-6">
            <Reveal delay={0.1}>
              <h2 className="text-[clamp(2.5rem,6vw,5rem)] font-light leading-[1.05] tracking-[-0.05em]">
                {t.headline}
              </h2>
            </Reveal>

            <Reveal delay={0.2} className="mt-8 space-y-6">
              <p className="text-sm leading-relaxed text-white/70">
                {t.body}
              </p>
              <div>
                <span className="block text-xs uppercase tracking-widest text-white/65">{t.directEmail}</span>
                <a
                  href={`mailto:${settings.email}`}
                  className="mt-1 inline-block border-b border-white/40 pb-1 text-xl transition-colors hover:border-white md:text-2xl"
                >
                  {settings.email} <span aria-hidden>↗</span>
                </a>
              </div>

              <div>
                <span className="mb-2 block text-xs uppercase tracking-widest text-white/65">{t.links}</span>
                <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                  {settings.socials.map((s) => (
                    <li key={s.label}>
                      <a href={s.href} target="_blank" rel="noopener noreferrer" className="text-white/75 transition-colors hover:text-white">
                        {s.label} <span aria-hidden>↗</span>
                      </a>
                    </li>
                  ))}
                  {settings.cvUrl && (
                    <li>
                      <a href={settings.cvUrl} download className="text-white/75 transition-colors hover:text-white">
                        {t.downloadCv} <span aria-hidden>↓</span>
                      </a>
                    </li>
                  )}
                </ul>
              </div>
            </Reveal>
          </div>

          {/* Kolom Kanan: Form Kirim Pesan */}
          <div className="lg:col-span-6">
            <Surface from={1}>
              <div className="sea-glass relative overflow-hidden rounded-[2.5rem] p-2 md:p-4">
                <Caustics className="opacity-20" />
                <div className="relative">
                  <ContactForm />
                </div>
              </div>
            </Surface>
          </div>
        </div>

        <div className="mt-24 flex flex-col justify-between gap-2 border-t border-white/10 pt-6 text-xs text-white/80 md:flex-row">
          <span className="font-semibold tracking-[0.3em] text-white/85">{settings.brand}</span>
          <span>
            {settings.name} · {settings.role}, {settings.location}
          </span>
        </div>
      </div>
    </footer>
  );
}
