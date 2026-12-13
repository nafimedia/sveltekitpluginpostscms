# Artikel & Blog (Posts) - Plugin Add-on untuk SvelteKit SaaS

Sistem manajemen konten dan blog publik multi-tenant dengan editor visual terpadu

---

## Spesifikasi Plugin
- **Slug**: `posts`
- **Versi**: `v1.1.0`
- **Rute Utama**: `/posts`
- **Total Berkas**: 35 berkas
- **Icon**: `FileText`

---

## Fitur Utama
- **Manajemen Artikel & Publikasi Multi-Tenant**: Kelola artikel dengan status *draft*, terbit, terjadwal, arsip, serta penghapusan aman (*soft delete*).
- **Editor Visual Rich Text WYSIWYG**: Dilengkapi `RichTextEditor` & `DocumentStudio` untuk menulis terstruktur lengkap tabel, gambar, embed YouTube, ekspor dokumen, dan bantuan AI.
- **Portal Blog Publik (`/blog` & `/blog/[slug]`)**: Halaman arsip dan detail artikel siap pakai lengkap penghitung tayangan serta navigasi kategori.
- **Pengelolaan Kategori & Tag Artikel**: Pengelompokan konten terstruktur dan terisolasi penuh untuk setiap tenant.
- **Moderasi Komentar Bertingkat**: Kontrol interaksi pembaca dengan status moderasi `approved`, `pending`, `spam`, dan `trash`.
- **Optimasi SEO per Artikel**: Pengaturan `meta_title`, `meta_description`, `meta_keywords`, slug URL kustom, dan *featured image*.

---

## Cara Instalasi ke dalam Boilerplate SaaS

Pastikan Anda berada di direktori akar (*root*) proyek SvelteKit SaaS Anda:

### Metode 1: Instalasi dari Folder Lokal Paket
```bash
npx tsx scripts/module-install.ts packages/posts
```

### Metode 2: Instalasi dari File ZIP Rilis
```bash
npx tsx scripts/module-install.ts dist/modules/posts-v1.1.0.zip
```

### Metode 3: Instalasi Langsung dari Rilis GitHub
```bash
npx tsx scripts/module-install.ts https://github.com/nafimedia/sveltekitpluginpostscms/releases/download/v1.1.0/posts-v1.1.0.zip
```

### Metode 4: Instalasi 1-Klik dari Antarmuka Web
Buka menu **Admin Settings > Plugin Manager > Tab "Plugin Store (GitHub)"**, lalu klik tombol **"Pasang (1-Click)"** pada modul Artikel & Blog (Posts).

---

## Apa yang Dilakukan oleh Skrip Installer?
1. **Penyalinan Berkas (*File Provisioning*)**: Menyalin seluruh berkas rute, komponen Svelte 5, dan layer service backend ke lokasi yang tepat di dalam folder proyek.
2. **Penyediaan Skema Database (*DDL Migration*)**: Mengeksekusi berkas `install.sql` untuk membuat seluruh tabel database secara aman (`CREATE TABLE IF NOT EXISTS`).
3. **Pendaftaran Modul Sistem (*Registry Activation*)**: Mendaftarkan entri modul ke tabel `system_modules` dengan status aktif (`installed` & `isEnabled: true`).

---

## Lisensi
Hak Cipta (c) 2026. Dikembangkan untuk arsitektur SvelteKit Enterprise SaaS.
