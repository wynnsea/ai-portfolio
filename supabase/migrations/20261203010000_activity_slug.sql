-- Halaman detail kegiatan (/activities/<slug>): tambah kolom slug di tabel activities.
-- Jalankan di Supabase Dashboard → SQL Editor. Aman dijalankan ulang.
-- Slug diisi otomatis dari judul (sama dengan fungsi slugify di lib/admin/content.ts),
-- jadi link yang sudah dibuat website sebelum migration ini tetap sama.
-- Kegiatan baru dari Admin → Kegiatan otomatis mendapat slug saat disimpan.

alter table public.activities add column if not exists slug text;

update public.activities
set slug = coalesce(nullif(trim(both '-' from left(regexp_replace(lower(title), '[^a-z0-9]+', '-', 'g'), 80)), ''), 'tanpa-judul')
where slug is null or slug = '';

-- Judul kembar: tambahkan id supaya slug tetap unik
update public.activities a
set slug = a.slug || '-' || a.id
where exists (select 1 from public.activities b where b.slug = a.slug and b.id < a.id);

create unique index if not exists activities_slug_key on public.activities (slug);
