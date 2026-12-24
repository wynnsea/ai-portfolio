import { after, NextResponse } from "next/server";
import { notifyNewMessage, verifyTurnstile } from "@/lib/contact-guard";
import { getPublicClient } from "@/lib/supabase/client";
import { getServiceClient } from "@/lib/supabase/server";
import { checkRateLimits, getClientIp, type RateLimitRule } from "@/lib/rate-limit";

const MAX_SUBMISSIONS_PER_DAY = 2;
const DAY = 24 * 60 * 60;

const PER_IP: RateLimitRule = { name: "contact-ip", limit: MAX_SUBMISSIONS_PER_DAY, windowSeconds: DAY };
const PER_EMAIL: RateLimitRule = { name: "contact-email", limit: MAX_SUBMISSIONS_PER_DAY, windowSeconds: DAY };

/** `code` dipakai form untuk memilih teks di kamus sesuai bahasa pengunjung; `message` untuk log & pemakai API lain */
const reject = (code: "name" | "email" | "message" | "verify" | "limit" | "server", message: string, status: number, headers?: HeadersInit) =>
  NextResponse.json({ ok: false, code, message }, { status, headers });

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const subject = typeof body?.subject === "string" ? body.subject.trim().slice(0, 200) : "";
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    const turnstileToken = typeof body?.turnstileToken === "string" ? body.turnstileToken : "";

    // Honeypot: field tersembunyi yang hanya diisi bot. Pura-pura berhasil supaya bot tidak mencoba cara lain.
    if (typeof body?.website === "string" && body.website.trim()) {
      return NextResponse.json({ ok: true, message: "Pesan terkirim." });
    }

    if (!name || name.length > 120) {
      return reject("name", "Nama wajib diisi (maksimal 120 karakter).", 400);
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email) || email.length > 200) {
      return reject("email", "Format email tidak valid.", 400);
    }

    if (!message || message.length < 2 || message.length > 5000) {
      return reject("message", "Pesan wajib diisi (2-5000 karakter).", 400);
    }

    const ip = getClientIp(req);

    // Verifikasi bot dulu, supaya bot tidak bisa menghabiskan kuota email milik orang lain
    if (!(await verifyTurnstile(turnstileToken, ip))) {
      return reject("verify", "Verifikasi keamanan gagal atau kedaluwarsa.", 403);
    }

    // Maksimal 2x per 24 jam, dihitung per IP dan per email
    const rate = await checkRateLimits([
      [ip, PER_IP],
      [email, PER_EMAIL],
    ]);
    if (!rate.allowed) {
      return reject("limit", `Batas pengiriman pesan tercapai (maksimal ${MAX_SUBMISSIONS_PER_DAY} pesan per hari).`, 429, {
        "Retry-After": String(Math.max(1, rate.retryAfter)),
      });
    }

    const record = {
      name,
      email,
      subject: subject || "Pesan dari Form Kontak Website",
      message,
      status: "Baru",
    };

    // Service role kalau ada; kalau tidak, klien publik (policy "publik mengirim pesan").
    // Jangan pakai .select() setelah insert: anon tidak punya izin SELECT di tabel messages,
    // sehingga insert + select akan ditolak RLS.
    const client = getServiceClient() ?? getPublicClient();
    const { error } = await client.from("messages").insert(record);

    if (error) {
      console.error("[contact] Gagal menyimpan pesan ke Supabase:", error.message);
      return reject("server", "Pesan gagal terkirim karena kendala server.", 502);
    }

    // Email pemberitahuan dikirim setelah respons, jadi pengunjung tidak ikut menunggu
    after(() => notifyNewMessage(record));

    return NextResponse.json({ ok: true, message: "Pesan terkirim." });
  } catch (err: unknown) {
    console.error("[contact] Error tak terduga:", err);
    return reject("server", "Terjadi kesalahan internal pada server.", 500);
  }
}
