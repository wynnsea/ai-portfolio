import type { Activity } from "@/lib/activities";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import { ActivityRows } from "@/components/activities/activity-rows";
import { Wave } from "@/components/wave";
import { ActivitiesHeader } from "@/components/section-headers";
import { EmptyState } from "@/components/empty-state";
import Link from "next/link";
import { fmtCount, getDictionary, localePath, type Locale } from "@/lib/i18n";

export function ActivitiesSection({ activities, lang = "id" }: { activities: Activity[]; lang?: Locale }) {
  const t = getDictionary(lang).activities;
  return (
    <section id="activities" className="relative overflow-hidden bg-white py-28 md:py-40">
      <Wave from="tertiary" />
      {/* Kanji 活動 ("kegiatan") di latar belakang */}
      <Parallax
        offset={220}
        className="text-outline pointer-events-none absolute -left-[4vw] top-[10%] select-none font-jp text-[40vw] leading-none md:text-[28vw]"
      >
        <span aria-hidden>活動</span>
      </Parallax>

      <div className="relative mx-auto max-w-7xl px-6 lg:pl-24">
        <ActivitiesHeader
          label={t.label}
          title={t.title}
          count={activities.length}
          countLabel={fmtCount(t.count, activities.length)}
          description={t.description}
        />

        {activities.length === 0 && <EmptyState kanji="活" title={t.empty} className="mt-16 md:mt-24" />}
      </div>

      {/* Baris foto selebar layar (di luar container supaya bisa keluar dari tepi) */}
      {activities.length > 0 && (
        <Reveal className="relative mt-16 md:mt-24">
          <ActivityRows activities={activities} />
        </Reveal>
      )}

      {activities.length > 0 && (
        <div className="relative mx-auto mt-14 flex max-w-7xl justify-end px-6 md:mt-20 lg:pl-24">
          <Link
            href={localePath(lang, "/activities")}
            className="group inline-flex items-center gap-3 border-b border-primary pb-1 text-sm font-medium"
          >
            {t.viewAll}
            <span aria-hidden className="transition-transform duration-500 ease-expo group-hover:translate-x-1">
              →
            </span>
          </Link>
        </div>
      )}
    </section>
  );
}
