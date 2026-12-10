import { about, site } from "@/lib/site";
import type { SiteSettings } from "@/lib/public-api";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import { Wave } from "@/components/wave";
import { AboutHeader } from "@/components/section-headers";
import { TakumiBuilding } from "@/components/takumi-building";
import { fmt, getDictionary, periodFor, type Locale } from "@/lib/i18n";

// Offset parallax berbeda untuk tiap kartu minat agar susunannya terasa hidup
const interestOffsets = [40, -50, 70, -30];

const SKILL_GROUP_KEYS = ["ai", "web", "tools"] as const;

export function AboutSection({ settings, lang = "id" }: { settings?: SiteSettings; lang?: Locale } = {}) {
  const t = getDictionary(lang).about;
  const name = settings?.name || "Wayan";
  const role = settings?.role || "Junior AI engineer";
  const story = [fmt(t.story1, { name, role }), t.story2];
  // Grup skill: nama grup & item AI diterjemahkan; nama tool/teknologi tetap
  const skills = about.skills.map((s, i) => ({
    group: t.skillGroups[SKILL_GROUP_KEYS[i]] ?? s.group,
    items: i === 0 ? t.aiSkills : s.items,
  }));

  return (
    <section id="about" className="relative overflow-hidden bg-tertiary py-28 md:py-40">
      <Wave from="white" />
      <Parallax
        offset={200}
        className="text-outline pointer-events-none absolute -right-[6vw] top-[6%] select-none font-jp text-[46vw] leading-none md:text-[34vw]"
      >
        <span aria-hidden>私</span>
      </Parallax>

      <div className="relative mx-auto max-w-7xl px-6 lg:pl-24">
        <AboutHeader
          label={t.label}
          title={t.title}
          titleJp="私について"
          photo={site.heroPhoto}
          facts={[
            { label: t.facts.role, value: role },
            { label: t.facts.base, value: settings?.location || site.location },
            { label: t.facts.focus, value: t.facts.focusValue },
            { label: t.facts.languages, value: t.facts.languagesValue },
          ]}
        />

        <div className="mt-16 grid gap-16 md:grid-cols-12 md:gap-10">
          <div className="space-y-8 md:col-span-7">
            {story.map((p, i) => (
              <Reveal key={i} delay={i * 0.1}>
                <p className={i === 0 ? "text-2xl font-light leading-snug tracking-tight md:text-3xl" : "text-base leading-relaxed text-secondary md:text-lg"}>
                  {p}
                </p>
              </Reveal>
            ))}
          </div>

          <div className="space-y-10 md:col-span-5 md:pl-6">
            <Reveal className="relative overflow-hidden bg-white p-6 shadow-[0_20px_50px_-30px_rgba(42,86,119,0.3)] md:p-8">
              {/* Siluet gedung kampus samar di belakang teks */}
              <TakumiBuilding className="pointer-events-none absolute inset-x-0 -bottom-1 h-auto w-full text-primary opacity-[0.22]" />
              <p className="relative text-xs uppercase tracking-[0.25em] text-secondary">{t.education}</p>
              <p className="relative mt-4 text-2xl font-light tracking-tight">{about.education.school}</p>
              <p className="relative mt-1 text-sm">{t.degree}</p>
              <p className="relative mt-1 text-sm text-secondary">{about.education.period}</p>
            </Reveal>

            <Reveal delay={0.1}>
              <p className="text-xs uppercase tracking-[0.25em] text-secondary">{t.experience}</p>
              <ul className="mt-4">
                {about.experience.map((e) => (
                  <li key={e.role} className="flex items-baseline justify-between gap-4 border-b border-line py-4">
                    <div>
                      <p className="font-medium">{e.role}</p>
                      <p className="text-sm text-secondary">{e.company}</p>
                    </div>
                    <p className="shrink-0 text-xs text-secondary">{periodFor(e.period, lang)}</p>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>

        {/* Skill */}
        <div className="mt-24 grid gap-10 md:grid-cols-3">
          {skills.map((s, i) => (
            <Reveal key={s.group} delay={i * 0.1} className="border-t border-primary pt-5">
              <p className="text-xs uppercase tracking-[0.25em] text-secondary">{String(i + 1).padStart(2, "0")}</p>
              <p className="mt-2 text-xl font-light tracking-tight">{s.group}</p>
              <ul className="mt-5 flex flex-wrap gap-2">
                {s.items.map((item) => (
                  <li key={item} className="rounded-full border border-line bg-white px-3.5 py-1.5 text-sm">
                    {item}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>

        {/* Minat: kartu kanji dengan parallax berbeda-beda */}
        <div className="mt-28">
          <Reveal>
            <p className="text-xs uppercase tracking-[0.25em] text-secondary">{t.interestsLabel}</p>
          </Reveal>
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
            {about.interests.map((it, i) => (
              <Parallax key={it.jp} offset={interestOffsets[i % interestOffsets.length]}>
                <Reveal delay={i * 0.08}>
                  <div className={`group flex aspect-[3/4] flex-col justify-between p-5 transition-colors duration-500 ${i % 2 ? "bg-white text-primary hover:bg-primary hover:text-white" : "bg-primary text-white hover:bg-white hover:text-primary"}`}>
                    <span className="text-xs opacity-50">{String(i + 1).padStart(2, "0")}</span>
                    <span className="font-jp text-5xl md:text-6xl">{it.jp}</span>
                    <span className="text-sm">{t.interests[i] ?? it.label}</span>
                  </div>
                </Reveal>
              </Parallax>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
