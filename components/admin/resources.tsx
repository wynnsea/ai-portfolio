"use client";

// Konfigurasi tabel CRUD tiap menu. Dipisah di modul client karena
// halaman (server component) hanya boleh mengirim props yang bisa diserialisasi.
import { CrudPage } from "@/components/admin/crud-page";

// Gambar template yang disimpan sebagai path shop (mis. /templates/a.jpg) dipratinjau dari domain shop
const SHOP_URL = process.env.NEXT_PUBLIC_SHOP_URL || "https://templates.wynnsea.my.id";

export function ShopTemplateTable() {
  return (
    <CrudPage
      resource="shop-template"
      title="Template Shop"
      description="Katalog template di shop.wynnsea.my.id. Perubahan tampil di shop dalam beberapa menit."
      singular="Template"
      searchKeys={["title", "category", "summary"]}
      filter={{ key: "status", label: "Filter status", options: ["Terbit", "Draft", "Arsip"] }}
      columns={[
        { key: "title", label: "Template", as: "main", subKey: "category", className: "w-[40%]" },
        { key: "price", label: "Harga (Rp)", className: "w-32" },
        { key: "downloadsCount", label: "Terjual", className: "w-24" },
        { key: "status", label: "Status", as: "badge", className: "w-28" },
      ]}
      fields={[
        { name: "title", label: "Nama template", required: true, placeholder: "mis. Harbor Sales Dashboard", hint: "Tanpa awalan Wynnsea dan tanpa tanda —", full: true },
        { name: "category", label: "Kategori", type: "select", options: ["Landing Page", "Dashboard", "SaaS", "Portfolio", "E-Commerce"] },
        { name: "status", label: "Status", type: "select", options: ["Draft", "Terbit", "Arsip"], hint: "Hanya status Terbit yang tampil di shop." },
        { name: "price", label: "Harga (Rupiah)", type: "number", placeholder: "0 untuk gratis", hint: "Isi 0 untuk template gratis." },
        { name: "techStack", label: "Tech stack", placeholder: "HTML, Tailwind", hint: "Pilihan: Next.js, Laravel, Tailwind, HTML. Pisahkan dengan koma." },
        { name: "demoUrl", label: "Link demo", type: "url", placeholder: "https://nama.demo.wynnsea.my.id", hint: "Kosongkan kalau belum ada demo.", full: true },
        { name: "summary", label: "Ringkasan", required: true, placeholder: "Satu kalimat yang tampil di kartu katalog", full: true },
        { name: "description", label: "Deskripsi", type: "textarea", required: true, full: true },
        { name: "features", label: "Fitur", type: "textarea", hint: "Satu fitur per baris.", full: true },
        { name: "thumbnailUrl", label: "Gambar kartu (4:3)", type: "image", previewBase: SHOP_URL, hint: "Tampil di kartu katalog. Kosongkan untuk memakai screenshot desktop pertama.", full: true },
        { name: "screenshots", label: "Screenshot desktop", type: "images", previewBase: SHOP_URL, hint: "Galeri di halaman detail, urut dari atas.", full: true },
        { name: "mobileScreenshots", label: "Screenshot HP", type: "images", previewBase: SHOP_URL, full: true },
        { name: "version", label: "Versi", placeholder: "v1.0.0" },
        { name: "fileSize", label: "Ukuran file", placeholder: "mis. 1.2 MB" },
        {
          name: "storageFilePath",
          label: "File zip template",
          type: "file",
          bucket: "shop-source-files",
          accept: ".zip,application/zip",
          hint: "Upload zip tanpa node_modules, .next, .git, dan .env. Hanya pembeli yang sudah lunas yang bisa mengunduhnya.",
          full: true,
        },
      ]}
    />
  );
}

export function ShopPesananTable() {
  return (
    <CrudPage
      resource="shop-pesanan"
      title="Pesanan Shop"
      description="Pesanan template dan desain custom dari shop.wynnsea.my.id."
      singular="Pesanan"
      allowCreate={false}
      titleKey="orderCode"
      editableFields={["status"]}
      searchKeys={["orderCode", "buyerEmail"]}
      filter={{ key: "status", label: "Filter status", options: ["PENDING", "PAID", "EXPIRED"] }}
      columns={[
        { key: "orderCode", label: "Pesanan", as: "main", subKey: "templateTitle", className: "w-[34%]" },
        { key: "buyerEmail", label: "Pembeli" },
        { key: "amountLabel", label: "Nominal", className: "w-32" },
        { key: "date", label: "Tanggal", className: "w-32" },
        { key: "statusLabel", label: "Status", as: "badge", className: "w-28" },
      ]}
      fields={[
        { name: "orderCode", label: "Kode pesanan" },
        { name: "templateTitle", label: "Template" },
        { name: "buyerEmail", label: "Email pembeli", type: "email" },
        { name: "amountLabel", label: "Nominal" },
        { name: "paymentMethod", label: "Metode bayar" },
        { name: "date", label: "Tanggal", type: "date" },
        { name: "status", label: "Status", type: "select", options: ["PENDING", "PAID", "EXPIRED"], hint: "PAID = lunas, pembeli bisa mengunduh file." },
        { name: "customSummary", label: "Catatan custom", type: "textarea", full: true },
      ]}
    />
  );
}

export function ProyekTable() {
  return (
    <CrudPage
      resource="proyek"
      title="Proyek"
      description="Kelola proyek yang tampil di halaman portfolio."
      singular="Proyek"
      searchKeys={["title", "category", "stack"]}
      filter={{ key: "status", label: "Filter status", options: ["Terbit", "Draft", "Arsip"] }}
      columns={[
        { key: "title", label: "Proyek", as: "main", subKey: "category", className: "w-[30%]" },
        { key: "role", label: "Peran" },
        { key: "scope", label: "Jenis", as: "badge", className: "w-28" },
        { key: "stage", label: "Rilis", as: "badge", className: "w-28" },
        { key: "year", label: "Tahun", className: "w-20" },
        { key: "status", label: "Status", as: "badge", className: "w-24" },
      ]}
      fields={[
        { name: "title", label: "Judul", required: true, placeholder: "mis. Minori AI RCR", full: true },
        { name: "titleJp", label: "Judul Jepang", placeholder: "採用AIシステム" },
        { name: "kanji", label: "Kanji cover", placeholder: "採" },
        { name: "tone", label: "Warna cover", type: "select", options: ["dark", "mid", "light"] },
        { name: "category", label: "Kategori", required: true, placeholder: "mis. AI Grading · Rekrutmen" },
        { name: "scope", label: "Jenis proyek", type: "select", options: ["Personal", "Profesional"], hint: "Profesional untuk proyek kerja atau klien, Personal untuk proyek pribadi." },
        { name: "stage", label: "Tahap rilis", type: "select", options: ["Development", "Live"], hint: "Live jika sudah bisa dipakai, Development jika masih dalam pengembangan." },
        { name: "year", label: "Tahun", required: true, placeholder: "2026" },
        { name: "role", label: "Peran", placeholder: "mis. Fullstack Developer" },
        { name: "duration", label: "Durasi", placeholder: "mis. 2 bulan" },
        { name: "status", label: "Status", type: "select", options: ["Draft", "Terbit", "Arsip"] },
        { name: "stack", label: "Tech stack", placeholder: "Laravel, React, MySQL", hint: "Pisahkan dengan koma", full: true },
        { name: "coverUrl", label: "Gambar cover", type: "image", hint: "Opsional. Upload gambar agar cover kanji di website diganti foto.", full: true },
        { name: "gallery", label: "Galeri gambar", type: "images", hint: "Opsional. Upload beberapa gambar untuk section Galeri di halaman detail proyek.", full: true },
        { name: "summary", label: "Ringkasan", type: "textarea", required: true, placeholder: "Jelaskan singkat proyek ini...", full: true },
        { name: "overview", label: "Gambaran proyek", type: "textarea", full: true },
        { name: "challenge", label: "Tantangan", type: "textarea", full: true },
        { name: "approach", label: "Pendekatan", type: "textarea", hint: "Satu langkah per baris.", full: true },
        { name: "results", label: "Hasil", type: "textarea", hint: "Satu hasil per baris dengan format: Nilai | Keterangan", full: true },
        { name: "demoUrl", label: "Link demo", type: "url" },
        { name: "sourceUrl", label: "Link source code", type: "url" },
        {
          name: "i18n",
          label: "Terjemahan EN / JA",
          type: "textarea",
          hint: "Dibuat otomatis oleh Gemini setelah disimpan. Boleh diedit (format JSON); edit manual dipertahankan selama teks Indonesianya tidak berubah.",
          full: true,
        },
      ]}
    />
  );
}

export function SertifikasiTable() {
  return (
    <CrudPage
      resource="sertifikasi"
      title="Sertifikasi"
      description="Sertifikat bahasa, teknis, dan pencapaian lainnya."
      singular="Sertifikat"
      searchKeys={["title", "issuer", "category"]}
      filter={{ key: "category", label: "Filter kategori", options: ["Japanese", "English", "Web Dev", "AI"] }}
      columns={[
        { key: "title", label: "Sertifikat", as: "main", subKey: "issuer", className: "w-[40%]" },
        { key: "category", label: "Kategori" },
        { key: "score", label: "Skor / Level" },
        { key: "year", label: "Tahun", className: "w-24" },
      ]}
      fields={[
        { name: "title", label: "Nama sertifikat", required: true, placeholder: "mis. JLPT N4", full: true },
        { name: "titleJp", label: "Judul Jepang", placeholder: "日本語能力試験" },
        { name: "kanji", label: "Kanji cover", placeholder: "証" },
        { name: "tone", label: "Warna cover", type: "select", options: ["dark", "mid", "light"] },
        { name: "issuer", label: "Penerbit", required: true, placeholder: "mis. Japan Foundation" },
        { name: "category", label: "Kategori", placeholder: "Japanese, English, Web Dev, AI" },
        { name: "year", label: "Tahun", placeholder: "mis. Des 2024" },
        { name: "score", label: "Skor / Level", placeholder: "mis. 520" },
        { name: "note", label: "Catatan", type: "textarea", full: true },
        { name: "coverUrl", label: "Foto sertifikat", type: "image", hint: "Gambar ini tampil di card dan popup sertifikat.", full: true },
        { name: "credentialUrl", label: "Link kredensial", type: "url", placeholder: "https://...", full: true },
        {
          name: "i18n",
          label: "Terjemahan EN / JA",
          type: "textarea",
          hint: "Dibuat otomatis oleh Gemini setelah disimpan. Boleh diedit (format JSON); edit manual dipertahankan selama teks Indonesianya tidak berubah.",
          full: true,
        },
      ]}
    />
  );
}

export function KegiatanTable() {
  return (
    <CrudPage
      resource="kegiatan"
      title="Kegiatan"
      description="Galeri kegiatan: fasilitator lomba, panitia, workshop, dan lainnya."
      singular="Kegiatan"
      searchKeys={["title", "role", "organizer"]}
      columns={[
        { key: "title", label: "Kegiatan", as: "main", subKey: "organizer", className: "w-[42%]" },
        { key: "role", label: "Peran" },
        { key: "year", label: "Tahun", className: "w-24" },
      ]}
      fields={[
        { name: "title", label: "Nama kegiatan", required: true, full: true },
        { name: "titleJp", label: "Judul Jepang", placeholder: "文化祭" },
        { name: "kanji", label: "Kanji cover", placeholder: "祭" },
        { name: "tone", label: "Warna cover", type: "select", options: ["dark", "mid", "light"] },
        { name: "category", label: "Kategori", placeholder: "Program, Facilitator, Industry..." },
        { name: "role", label: "Peran", required: true, placeholder: "mis. Fasilitator" },
        { name: "organizer", label: "Penyelenggara", placeholder: "mis. Politeknik Takumi" },
        { name: "year", label: "Tahun", placeholder: "2025" },
        { name: "focus", label: "Fokus crop foto", placeholder: "50% 70%", hint: "Opsional, format CSS object-position." },
        { name: "photos", label: "Foto kegiatan", type: "images", hint: "Upload satu atau beberapa foto. Foto pertama menjadi cover, sisanya tampil di slideshow.", full: true },
        { name: "description", label: "Deskripsi", type: "textarea", placeholder: "Ceritakan singkat kegiatannya...", full: true },
        {
          name: "i18n",
          label: "Terjemahan EN / JA",
          type: "textarea",
          hint: "Dibuat otomatis oleh Gemini setelah disimpan. Boleh diedit (format JSON); edit manual dipertahankan selama teks Indonesianya tidak berubah.",
          full: true,
        },
      ]}
    />
  );
}

export function ArtikelTable() {
  return (
    <CrudPage
      resource="artikel"
      title="Artikel"
      description="Tulis dan kelola artikel blog."
      singular="Artikel"
      searchKeys={["title", "category", "excerpt"]}
      filter={{ key: "status", label: "Filter status", options: ["Draft", "Terbit", "Arsip"] }}
      columns={[
        { key: "title", label: "Judul", as: "main", subKey: "excerpt", className: "w-[44%]" },
        { key: "category", label: "Kategori" },
        { key: "date", label: "Tanggal", className: "w-32" },
        { key: "status", label: "Status", as: "badge", className: "w-28" },
      ]}
      fields={[
        { name: "title", label: "Judul", required: true, full: true },
        { name: "titleJp", label: "Judul Jepang", placeholder: "採用AI" },
        { name: "kanji", label: "Kanji cover", placeholder: "書" },
        { name: "tone", label: "Warna cover", type: "select", options: ["dark", "mid", "light"] },
        { name: "category", label: "Kategori", placeholder: "Integrasi AI, Budaya Jepang, Web Dev..." },
        { name: "date", label: "Tanggal terbit", type: "date" },
        { name: "status", label: "Status", type: "select", options: ["Draft", "Terbit", "Arsip"] },
        { name: "coverUrl", label: "Gambar cover", type: "image", hint: "Opsional. Cover ini tampil di daftar dan halaman artikel.", full: true },
        { name: "excerpt", label: "Ringkasan", required: true, placeholder: "1-2 kalimat pembuka", full: true },
        {
          name: "content",
          label: "Isi artikel",
          type: "textarea",
          placeholder: "Mulai menulis di sini...",
          hint: "Pisahkan paragraf dengan baris kosong. Format: ## subjudul, - poin daftar, > kutipan, ``` blok kode ```",
        },
        {
          name: "i18n",
          label: "Terjemahan EN / JA",
          type: "textarea",
          hint: "Dibuat otomatis oleh Gemini setelah disimpan. Boleh diedit (format JSON); edit manual dipertahankan selama teks Indonesianya tidak berubah.",
          full: true,
        },
      ]}
    />
  );
}

export function PesanTable() {
  return (
    <CrudPage
      resource="pesan"
      title="Pesan"
      description="Pesan masuk dari form kontak website."
      singular="Pesan"
      allowCreate={false}
      titleKey="subject"
      searchKeys={["name", "email", "subject"]}
      filter={{ key: "status", label: "Filter status", options: ["Baru", "Dibaca", "Dibalas"] }}
      columns={[
        { key: "subject", label: "Subjek", as: "main", subKey: "name", className: "w-[42%]" },
        { key: "email", label: "Email" },
        { key: "date", label: "Tanggal", className: "w-32" },
        { key: "status", label: "Status", as: "badge", className: "w-28" },
      ]}
      fields={[
        { name: "name", label: "Nama" },
        { name: "email", label: "Email", type: "email" },
        { name: "subject", label: "Subjek", full: true },
        { name: "date", label: "Tanggal", type: "date" },
        { name: "status", label: "Status", type: "select", options: ["Baru", "Dibaca", "Dibalas"] },
        { name: "message", label: "Isi pesan", type: "textarea" },
      ]}
    />
  );
}
