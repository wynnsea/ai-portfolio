-- Terjemahan konten website ke bahasa Inggris (/en) dan Jepang (/ja).
-- Jalankan di Supabase Dashboard → SQL Editor. Aman dijalankan ulang.
--
-- Kolom i18n berisi: { "en": { kolom: nilai }, "ja": { kolom: nilai }, "_hash": "..." }
-- Nama kolom di dalamnya sama dengan kolom aslinya (mis. title, summary, content).
-- Diisi otomatis oleh Gemini saat konten disimpan di panel admin, atau lewat
-- Admin → Pengaturan → Website → "Terjemahkan yang belum". Kolom kosong = tampil bahasa Indonesia.
-- RLS tabel tidak berubah: publik tetap hanya bisa membaca, admin yang bisa menulis.

alter table public.projects       add column if not exists i18n jsonb not null default '{}'::jsonb;
alter table public.posts          add column if not exists i18n jsonb not null default '{}'::jsonb;
alter table public.certifications add column if not exists i18n jsonb not null default '{}'::jsonb;
alter table public.activities     add column if not exists i18n jsonb not null default '{}'::jsonb;
alter table public.settings       add column if not exists i18n jsonb not null default '{}'::jsonb;

comment on column public.projects.i18n is 'Terjemahan en/ja kolom teks (lihat lib/i18n/content.ts)';
comment on column public.posts.i18n is 'Terjemahan en/ja kolom teks (lihat lib/i18n/content.ts)';
comment on column public.certifications.i18n is 'Terjemahan en/ja kolom teks (lihat lib/i18n/content.ts)';
comment on column public.activities.i18n is 'Terjemahan en/ja kolom teks (lihat lib/i18n/content.ts)';
comment on column public.settings.i18n is 'Terjemahan en/ja kolom teks (lihat lib/i18n/content.ts)';
