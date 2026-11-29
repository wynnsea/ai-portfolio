-- Mengisi cover_url untuk proyek minori-ai-rcr dengan gambar mockup baru.
-- Jalankan manual di Supabase Dashboard → SQL Editor. Aman dijalankan ulang.

update public.projects
set cover_url = '/images/projects/minori-ai-rcr.webp'
where slug = 'minori-ai-rcr';
