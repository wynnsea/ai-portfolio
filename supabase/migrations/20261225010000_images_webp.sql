-- Foto kegiatan dan sertifikat bawaan repo sekarang WebP (public/activities, public/certifications). Alamatnya di
-- database disamakan dengan berkas yang baru. Foto yang diunggah lewat admin tidak tersentuh.
-- Jalankan manual di Supabase Dashboard → SQL Editor SETELAH situs versi ini terpasang. Aman dijalankan ulang.

update public.certifications
set cover_url = replace(cover_url, '.jpg', '.webp')
where cover_url in (
  '/certifications/jlpt-n4.jpg',
  '/certifications/junior-web-developer.jpg',
  '/certifications/toefl.jpg',
  '/certifications/itep.jpg'
);

update public.activities
set photos = array_replace(array_replace(array_replace(array_replace(array_replace(photos,
  '/activities/nusantara-data-center-academy.jpg', '/activities/nusantara-data-center-academy.webp'),
  '/activities/fasilitator-bunkasai.jpg', '/activities/fasilitator-bunkasai.webp'),
  '/activities/learning-factory-minori.jpg', '/activities/learning-factory-minori.webp'),
  '/activities/hi-tech-berbagi.jpg', '/activities/hi-tech-berbagi.webp'),
  '/activities/makrab-hima-ti.jpg', '/activities/makrab-hima-ti.webp')
where photos && array[
  '/activities/nusantara-data-center-academy.jpg',
  '/activities/fasilitator-bunkasai.jpg',
  '/activities/learning-factory-minori.jpg',
  '/activities/hi-tech-berbagi.jpg',
  '/activities/makrab-hima-ti.jpg'
];
