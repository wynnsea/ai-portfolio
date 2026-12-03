-- Kegiatan baru: DevFest Bogor (Google Developer Groups Bogor).
-- Jalankan di Supabase Dashboard → SQL Editor SETELAH 20261202000000_content_i18n.sql (butuh kolom i18n).
-- Aman dijalankan ulang: tidak menambah baris kalau judul yang sama sudah ada.
-- Foto ada di repo portfolio: public/activities/devfest-bogor-1.webp & devfest-bogor-2.webp
-- Terjemahan EN/JA sudah disertakan (_hash = sidik jari teks Indonesia, supaya tidak diterjemahkan ulang).
-- Tahun dikosongkan (sama seperti kegiatan lain); isi lewat Admin → Kegiatan kalau mau ditampilkan.

insert into public.activities (title, role, organizer, year, description, title_jp, kanji, tone, category, photos, focus, i18n)
select
  'DevFest Bogor',
  'Peserta',
  'Google Developer Groups Bogor',
  null,
  'Ikut DevFest Bogor, acara tahunan komunitas Google Developer Groups. Dengerin langsung sesi para pembicara dan kenalan sama banyak developer lain dari Bogor dan sekitarnya.',
  'デブフェスト',
  '開',
  'mid',
  'Community',
  array['/activities/devfest-bogor-1.webp', '/activities/devfest-bogor-2.webp']::text[],
  '22% 45%',
  '{
    "en": {
      "title": "DevFest Bogor",
      "role": "Attendee",
      "organizer": "Google Developer Groups Bogor",
      "description": "Joined DevFest Bogor, the annual community event by Google Developer Groups. Listened to the speakers'' sessions firsthand and met lots of other developers from Bogor and nearby.",
      "category": "Community"
    },
    "ja": {
      "title": "DevFest Bogor",
      "role": "参加者",
      "organizer": "Google Developer Groups Bogor",
      "description": "Google Developer Groupsが毎年開催するコミュニティイベント、DevFest Bogorに参加しました。登壇者のセッションを直接聞き、ボゴールや近隣の多くの開発者と交流しました。",
      "category": "コミュニティ"
    },
    "_hash": "16ujcjy"
  }'::jsonb
where not exists (select 1 from public.activities where title = 'DevFest Bogor');
