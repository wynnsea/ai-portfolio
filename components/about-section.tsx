import { about, site } from "@/lib/site";
import type { SiteSettings } from "@/lib/public-api";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import { AboutHeader } from "@/components/section-headers";
import { Caustics, TiltCard } from "@/components/ocean/sea-fx";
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
    <section id="about" className="sea-ink relative overflow-hidden py-28 md:py-40">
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

          {/* Catatan penyelaman: pendidikan & pengalaman sebagai titik-titik di sepanjang satu arus */}
          <Reveal className="md:col-span-5">
            <TiltCard max={4} className="rounded-[2rem]">
              <div className="sea-glass relative overflow-hidden rounded-[2rem] p-6 md:p-8">
                <Caustics className="opacity-40" />
                {/* Siluet gedung kampus samar, seperti kota yang tenggelam di dasar kartu */}
                <TakumiBuilding className="pointer-events-none absolute inset-x-0 -bottom-1 h-auto w-full text-accent opacity-[0.1]" />
                <ol className="relative space-y-8">
                  <span aria-hidden className="absolute bottom-3 left-[5px] top-3 w-px bg-gradient-to-b from-accent via-accent/30 to-transparent" />
                  <li className="relative pl-8">
                    <span aria-hidden className="absolute left-0 top-1 size-[11px] rounded-full bg-accent shadow-[0_0_14px_rgba(167,216,242,0.9)]" />
                    <p className="text-xs uppercase tracking-[0.25em] text-accent">{t.education}</p>
                    <p className="mt-2 text-2xl font-light tracking-tight">{about.education.school}</p>
                    <p className="mt-1 text-sm">{t.degree}</p>
                    <p className="mt-1 text-sm text-secondary">{about.education.period}</p>
                  </li>
                  {about.experience.map((e, i) => (
                    <li key={e.role} className="relative pl-8">
                      <span aria-hidden className="absolute left-0 top-1 size-[11px] rounded-full border border-accent bg-abyss" />
                      {i === 0 && <p className="mb-2 text-xs uppercase tracking-[0.25em] text-accent">{t.experience}</p>}
                      <p className="font-medium">{e.role}</p>
                      <p className="text-sm text-secondary">{e.company}</p>
                      <p className="mt-1 text-xs text-secondary">{periodFor(e.period, lang)}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </TiltCard>
          </Reveal>
        </div>

        {/* Skill: tiga "kolam" kaca, chip mengapung dengan irama berbeda */}
        <div className="mt-24 grid gap-5 md:grid-cols-3 md:gap-6">
          {skills.map((s, i) => (
            <Reveal key={s.group} delay={i * 0.12} className={i === 1 ? "md:translate-y-10" : ""}>
              <TiltCard className="h-full rounded-[2.5rem_2.5rem_1.5rem_1.5rem]">
                <div className="sea-glass relative h-full overflow-hidden rounded-[2.5rem_2.5rem_1.5rem_1.5rem] px-6 pb-7 pt-8">
                  <Caustics className="opacity-25" />
                  <p className="relative text-center text-xs uppercase tracking-[0.3em] text-accent">{String(i + 1).padStart(2, "0")}</p>
                  <p className="relative mt-2 text-center text-2xl font-light tracking-tight">{s.group}</p>
                  <ul className="relative mt-6 flex flex-wrap justify-center gap-2">
                    {s.items.map((item, k) => (
                      <li
                        key={item}
                        className="sea-float rounded-full border border-foam/15 bg-foam/[0.06] px-3.5 py-1.5 text-sm"
                        style={{ animationDelay: `${-((k * 1.3 + i) % 6)}s`, animationDuration: `${5 + (k % 3)}s` }}
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </TiltCard>
            </Reveal>
          ))}
        </div>

        {/* Minat: gelembung kaca berisi kanji, parallax berbeda-beda */}
        <div className="mt-32">
          <Reveal>
            <p className="text-center text-xs uppercase tracking-[0.25em] text-secondary">{t.interestsLabel}</p>
          </Reveal>
          <div className="mt-10 grid grid-cols-2 gap-5 md:grid-cols-4 md:gap-8">
            {about.interests.map((it, i) => (
              <Parallax key={it.jp} offset={interestOffsets[i % interestOffsets.length]}>
                <Reveal delay={i * 0.08}>
                  <div
                    className="sea-float"
                    style={{ animationDelay: `${-i * 1.6}s`, animationDuration: `${7 + i}s` }}
                  >
                    <div className="group relative grid aspect-square place-items-center overflow-hidden rounded-full bg-[radial-gradient(circle_at_50%_120%,rgb(167_216_242/0.22),rgb(8_24_38/0.55)_60%)] text-center shadow-[inset_0_0_30px_rgb(167_216_242/0.18),0_30px_50px_-30px_rgb(0_0_0/0.8)] ring-1 ring-foam/20 transition-transform duration-700 ease-expo hover:scale-[1.07]">
                      {/* Kilau pantulan di permukaan gelembung */}
                      <span aria-hidden className="absolute left-[18%] top-[12%] h-[14%] w-[26%] -rotate-[28deg] rounded-full bg-foam/30 blur-[3px]" />
                      <span className="relative flex flex-col items-center gap-2 px-4">
                        <span className="font-jp text-4xl text-foam transition-colors duration-500 group-hover:text-accent lg:text-6xl">{it.jp}</span>
                        <span className="text-xs text-secondary lg:text-sm">{t.interests[i] ?? it.label}</span>
                      </span>
                    </div>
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
