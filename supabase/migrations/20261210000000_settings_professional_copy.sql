-- Deskripsi profil di hero dibuat lebih profesional (tetap ramah), menggantikan versi santai sebelumnya.
-- Jalankan di Supabase Dashboard → SQL Editor. Aman dijalankan ulang.
-- Terjemahan (kolom i18n) dikosongkan supaya dibuat ulang otomatis oleh Gemini saat website dibuka
-- (lib/i18n/auto-translate.ts), atau lewat Admin → Pengaturan → Website → "Terjemahkan yang belum".
-- Teks ini juga bisa diubah kapan saja lewat Admin → Pengaturan.

update public.settings
set
  description = 'Lulusan D3 Teknologi Informasi Politeknik Takumi. Saya membangun aplikasi web dan mobile berbasis AI, dari integrasi LLM dan RAG hingga otomasi alur kerja.',
  i18n = '{}'::jsonb
where id = 1;
