import { requireAdmin } from "@/lib/admin-auth";
import { translateRow, type TranslateOutcome } from "@/lib/ai/translate-content";
import { TRANSLATABLE_FIELDS, type TranslatableTable } from "@/lib/i18n/content";

export const maxDuration = 300;

const TABLES = Object.keys(TRANSLATABLE_FIELDS) as TranslatableTable[];
const isTable = (value: unknown): value is TranslatableTable => typeof value === "string" && (TABLES as string[]).includes(value);

/**
 * Terjemahan konten ke Inggris & Jepang (Gemini), dipanggil dari panel admin:
 * - { table, id, force? }         → satu baris (otomatis setelah disimpan di admin)
 * - { action: "missing", force? } → semua baris yang belum diterjemahkan / teks Indonesianya berubah
 */
export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const force = body?.force === true;

  if (isTable(body?.table) && Number.isInteger(Number(body?.id))) {
    try {
      const outcome = await translateRow(auth.client, body.table, Number(body.id), force);
      return Response.json({ outcome }, { status: outcome === "failed" ? 502 : 200 });
    } catch (e) {
      return Response.json({ error: e instanceof Error ? e.message : "Gagal menerjemahkan." }, { status: 500 });
    }
  }

  if (body?.action === "missing") {
    const started = Date.now();
    const summary: Record<TranslateOutcome, number> = { translated: 0, unchanged: 0, failed: 0, empty: 0 };
    let remaining = 0;
    for (const table of TABLES) {
      const { data, error } = await auth.client.from(table).select("id").order("id");
      if (error) return Response.json({ error: `Kolom i18n belum ada? ${error.message}` }, { status: 500 });
      for (const row of data as { id: number }[]) {
        // Sisakan waktu sebelum batas durasi fungsi; sisanya dikerjakan di klik berikutnya
        if (Date.now() - started > 240_000) {
          remaining++;
          continue;
        }
        try {
          summary[await translateRow(auth.client, table, row.id, force)]++;
        } catch {
          summary.failed++;
        }
      }
    }
    return Response.json({ summary, remaining });
  }

  return Response.json({ error: "Permintaan tidak dikenal." }, { status: 400 });
}
