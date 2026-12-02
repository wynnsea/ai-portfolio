import type { Activity } from "@/lib/activities";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import { ActivityRows } from "@/components/activities/activity-rows";
import { Wave } from "@/components/wave";
import { ActivitiesHeader } from "@/components/section-headers";
import { EmptyState } from "@/components/empty-state";

export function ActivitiesSection({ activities }: { activities: Activity[] }) {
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
          label="05 / Di Luar Kerja"
          title="Kegiatan"
          count={activities.length}
          description="Di luar ngoding, saya ikut program industri, jadi fasilitator, dan aktif di kegiatan kampus. Klik fotonya buat lihat ceritanya."
        />

        {activities.length === 0 && <EmptyState kanji="活" title="Belum ada kegiatan" className="mt-16 md:mt-24" />}
      </div>

      {/* Baris foto selebar layar (di luar container supaya bisa keluar dari tepi) */}
      {activities.length > 0 && (
        <Reveal className="relative mt-16 md:mt-24">
          <ActivityRows activities={activities} />
        </Reveal>
      )}
    </section>
  );
}
