-- Mengisi galeri gambar untuk 4 proyek personal (Flutter) dan memperbarui teks wynnsea-agent (HP ke server).
-- Jalankan manual di Supabase Dashboard → SQL Editor. Aman dijalankan ulang.

alter table public.projects
  add column if not exists gallery text[] not null default '{}';

update public.projects
set
  summary = 'Aplikasi HP untuk ngoding lewat prompt dan me-review git diff secara langsung, tersambung ke server lewat WynnDiff Bridge.',
  overview = 'Wynnsea Agent (WynnDiff) adalah aplikasi mobile untuk remote coding. Dari HP, saya bisa mengirim prompt ke AI, memantau sesi kerja, membuka daftar repository di server, dan me-review perubahan kode dalam bentuk git diff. Aplikasinya tersambung ke WynnDiff Bridge, service kecil berbahasa Go yang berjalan di server dan diakses lewat jaringan Tailscale.',
  challenge = 'Ngoding biasanya harus di depan laptop. Saya ingin bisa memberi instruksi ke AI dan mengecek hasilnya dari HP, tapi perubahan kode tetap harus bisa dibaca dengan jelas sebelum disimpan, dan koneksi ke server harus aman tanpa membuka port ke internet.',
  approach = '["Merancang UI/UX mobile dengan Clean Architecture dan Riverpod: dashboard sesi, daftar repository, log, pengaturan host, dan halaman Git Diff Review.","Membuat avatar AI dengan beberapa ekspresi yang berubah sesuai status sesi.","Membangun WynnDiff Bridge dengan Go tanpa dependensi luar sebagai penghubung aplikasi dengan repository di server.","Menyambungkan HP dan server lewat Tailscale supaya bridge hanya bisa diakses perangkat milik sendiri."]'::jsonb,
  results = '[{"value":"HP → Server","label":"Prompt dari HP, kode dikerjakan di server"},{"value":"Git diff","label":"Review perubahan sebelum disimpan"},{"value":"Go","label":"Bridge ringan tanpa dependensi luar"}]'::jsonb,
  gallery = array[
    '/images/projects/wynnsea-agent-chat.webp',
    '/images/projects/wynnsea-agent-diff.webp'
  ]::text[]
where slug = 'wynnsea-agent';

update public.projects
set gallery = array[
  '/images/projects/smart-home-stats.webp',
  '/images/projects/smart-home-control.webp'
]::text[]
where slug = 'wynnsea-smart-home';

update public.projects
set gallery = array[
  '/images/projects/study-buddy-tutor.webp',
  '/images/projects/study-buddy-focus.webp'
]::text[]
where slug = 'study-buddy';

update public.projects
set gallery = array[
  '/images/projects/warga-digital-warga.webp',
  '/images/projects/warga-digital-surat.webp'
]::text[]
where slug = 'warga-digital';
