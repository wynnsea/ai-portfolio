"use client";

import { usePathname } from "next/navigation";
import { ErrorContent } from "@/components/error-content";
import { useI18n } from "@/components/providers/i18n-provider";
import { isHomePath } from "@/lib/i18n";

/** Halaman publik yang gagal ditampilkan. Laut, navbar, dan SEA AI milik layout tetap hidup di sekelilingnya. */
export default function SiteError({ retry }: { error: unknown; retry: () => void }) {
  const { t, href } = useI18n();
  const home = isHomePath(usePathname() ?? "/");
  return <ErrorContent t={t} home={home ? undefined : href("/")} onRetry={retry} />;
}
