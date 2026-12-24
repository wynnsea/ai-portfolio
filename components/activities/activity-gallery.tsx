"use client";

import { useCallback, useState } from "react";
import Image from "next/image";
import { AnimatePresence } from "motion/react";
import type { Activity } from "@/lib/activities";
import { ActivityLightbox } from "@/components/activities/activity-card";
import { GlassFrame } from "@/components/ocean/porthole";
import { TiltCard } from "@/components/ocean/sea-fx";
import { Surface } from "@/components/ocean/surface";
import { useI18n } from "@/components/providers/i18n-provider";
import { fmt } from "@/lib/i18n/format";

/**
 * Semua foto kegiatan di halaman detail: berwarna dan utuh (tidak dipotong).
 * Foto pertama selebar penuh, sisanya dua kolom. Klik foto = lihat ukuran penuh (slideshow).
 */
export function ActivityGallery({ activity, index }: { activity: Activity; index: number }) {
  const photos = activity.photos ?? [];
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const t = useI18n().t.activities;

  return (
    <>
      <div className="grid gap-6 md:grid-cols-2 md:gap-8">
        {photos.map((src, i) => (
          <Surface key={src} from={i === 0 ? 0 : i % 2 ? -1 : 1} delay={(i % 2) * 0.08} className={i === 0 || photos.length === 2 ? "md:col-span-2" : ""}>
            <TiltCard max={2} className="rounded-[2rem]">
              <button type="button" onClick={() => setOpen(i)} aria-label={fmt(t.openPhoto, { n: i + 1 })} className="group block w-full cursor-zoom-in">
                <GlassFrame>
                  <Image
                    src={src}
                    alt={fmt(t.photoAlt, { title: activity.title, n: i + 1 })}
                    width={1600}
                    height={1066}
                    sizes={i === 0 || photos.length === 2 ? "(min-width: 1280px) 1150px, 100vw" : "(min-width: 768px) 50vw, 100vw"}
                    unoptimized={!src.startsWith("/")}
                    className="h-auto w-full transition-transform duration-[1200ms] ease-expo group-hover:scale-[1.02]"
                  />
                </GlassFrame>
              </button>
            </TiltCard>
          </Surface>
        ))}
      </div>

      <AnimatePresence>
        {open !== null && <ActivityLightbox activity={activity} index={index} start={open} onClose={close} />}
      </AnimatePresence>
    </>
  );
}
