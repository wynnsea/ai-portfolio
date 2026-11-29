-- Menambahkan kolom gallery (text[]) pada tabel public.projects
-- untuk menyimpan daftar gambar galeri di halaman detail proyek.
-- Jalankan manual di Supabase Dashboard → SQL Editor. Aman dijalankan ulang.

alter table public.projects
  add column if not exists gallery text[] not null default '{}';

update public.projects
set gallery = array[
  '/images/projects/minori-ai-rcr-asisten.webp',
  '/images/projects/minori-ai-rcr-grading.webp'
]::text[]
where slug = 'minori-ai-rcr';
