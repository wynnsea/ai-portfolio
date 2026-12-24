-- Merapikan bahasa Indonesia pada isi situs: kata santai ("ngoding", "gak", "dengerin") dan campuran bahasa Inggris
-- di proyek Wynnsea Agent & Minori AI RCR, kategori proyek mobile, kegiatan DevFest Bogor, dan catatan dua sertifikat.
-- Hanya potongan kalimat di bawah yang diganti; isi lain, termasuk hasil edit di admin, tidak tersentuh.
-- Terjemahan Inggris & Jepang untuk baris yang berubah dibuat ulang otomatis saat situs dibuka.
-- Jalankan manual di Supabase Dashboard → SQL Editor. Aman dijalankan ulang.

update public.projects
set
  summary = replace(replace(summary,
    'ngoding lewat prompt dan me-review git diff', 'menulis kode lewat prompt dan meninjau git diff'),
    'tersambung ke server', 'terhubung ke server'),
  overview = replace(replace(overview,
    'me-review perubahan kode', 'meninjau perubahan kode'),
    'Aplikasinya tersambung ke', 'Aplikasi ini terhubung ke'),
  challenge = replace(replace(challenge,
    'Ngoding biasanya', 'Menulis kode biasanya'),
    'mengecek hasilnya', 'memeriksa hasilnya')
where slug = 'wynnsea-agent';

update public.projects
set
  summary = replace(summary,
    'jadi tim rekrutmen bisa langsung filter kandidat', 'sehingga tim rekrutmen bisa langsung memfilter kandidat'),
  overview = replace(overview,
    'tim rekrutmen tinggal filter dan urutkan kandidat berdasarkan grade, gak perlu cek satu per satu lagi.',
    'tim rekrutmen cukup memfilter dan mengurutkan kandidat berdasarkan grade, tanpa perlu memeriksa satu per satu.'),
  challenge = replace(challenge,
    'satu per satu itu makan waktu, dan hasilnya bisa beda-beda tergantung siapa yang menilai',
    'satu per satu memakan waktu, dan hasilnya bisa berbeda tergantung siapa yang menilai')
where slug = 'minori-ai-rcr';

update public.projects
set category = replace(category, 'Mobile App ·', 'Aplikasi Mobile ·')
where category like 'Mobile App ·%';

update public.activities
set description = replace(replace(description,
  'Ikut DevFest Bogor', 'Mengikuti DevFest Bogor'),
  'Dengerin langsung sesi para pembicara dan kenalan sama banyak developer lain',
  'Saya menyimak langsung sesi para pembicara dan berkenalan dengan banyak developer lain')
where title = 'DevFest Bogor';

update public.certifications
set note = 'Ujian kemampuan bahasa Jepang, tingkat N4'
where note = 'Japanese-Language Proficiency Test level N4';

update public.certifications
set note = 'Tingkat menengah (CEFR B1)'
where note = 'Intermediate level (CEFR B1)';
