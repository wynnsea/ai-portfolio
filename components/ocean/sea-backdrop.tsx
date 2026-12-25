"use client";

import { usePathname } from "next/navigation";
import { DepthGauge } from "@/components/ocean/depth-gauge";
import { diveStart } from "@/components/ocean/dive";
import { OceanWorld } from "@/components/ocean/ocean-world";
import { splitLocale } from "@/lib/i18n/config";

/**
 * Laut 3D + pengukur kedalaman di belakang semua halaman publik. Kedalaman awal mengikuti jenis halaman (diveStart);
 * `start` diisi untuk halaman yang tidak dikenali dari alamatnya (404 = dasar palung).
 */
export function SeaBackdrop({ start }: { start?: number }) {
  const { path } = splitLocale(usePathname() ?? "/");
  const from = start ?? diveStart(path);
  return (
    <>
      <OceanWorld start={from} page={path} />
      <DepthGauge start={from} page={path} />
    </>
  );
}
