"use client";

import { useState } from "react";
import { Languages, Loader2 } from "lucide-react";
import { translateMissing, type TranslateSummary } from "@/lib/admin/translate";
import { Button, useToast } from "@/components/admin/ui";
import { Collapse } from "@/components/motion/presence";

/**
 * Terjemahan konten website (proyek, artikel, sertifikasi, kegiatan, profil) ke Inggris & Jepang.
 * Konten baru/diubah diterjemahkan otomatis saat disimpan; panel ini untuk mengisi yang belum
 * (mis. konten lama) atau menerjemahkan ulang semuanya.
 */
export function TranslatePanel() {
  const toast = useToast();
  const [busy, setBusy] = useState<"missing" | "all" | null>(null);
  const [result, setResult] = useState<TranslateSummary | null>(null);

  async function run(force: boolean) {
    if (force && !window.confirm("Terjemahkan ulang SEMUA konten? Terjemahan yang kamu edit manual akan ditimpa.")) return;
    setBusy(force ? "all" : "missing");
    try {
      const data = await translateMissing(force);
      setResult(data);
      toast(data.summary.failed ? "Sebagian konten gagal diterjemahkan, coba lagi." : "Terjemahan selesai.");
    } catch (error) {
      toast(error instanceof Error ? error.message : "Terjemahan gagal.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="rounded-2xl bg-white/50 p-4">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-ad-soft text-ad-deep">
          <Languages className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">Terjemahan website (English & 日本語)</p>
          <p className="text-xs text-ad-muted">
            Konten diterjemahkan otomatis oleh Gemini setiap kali disimpan. Pakai tombol ini untuk konten lama yang belum
            punya terjemahan. Website tampil dalam bahasa Inggris di /, Indonesia di /id, dan Jepang di /ja.
          </p>
          <Collapse open={!!result} className="pt-2">
            {result && (
            <p className="text-xs text-ad-ink">
              Diterjemahkan: {result.summary.translated} · Sudah sesuai: {result.summary.unchanged} · Gagal: {result.summary.failed}
              {result.remaining > 0 && ` · Belum sempat: ${result.remaining} (klik lagi untuk melanjutkan)`}
            </p>
            )}
          </Collapse>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button variant="ghost" disabled={busy !== null} onClick={() => void run(true)}>
          {busy === "all" && <Loader2 className="size-4 animate-spin" />} Terjemahkan ulang semua
        </Button>
        <Button disabled={busy !== null} onClick={() => void run(false)}>
          {busy === "missing" && <Loader2 className="size-4 animate-spin" />} Terjemahkan yang belum
        </Button>
      </div>
    </div>
  );
}
