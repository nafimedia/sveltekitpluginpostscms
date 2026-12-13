# Document Studio (`$lib/components/editor`)

Engine penyunting naskah dokumen berstandar enterprise berbasis **Tiptap** dan **Svelte 5 (Runes Mode)** dengan kanvas fisik A4/Folio, penggaris dokumen, penataan halaman (margin cm, orientasi, watermark), sistem ekspor berkas (DOCX, PDF, HTML), auto-recovery lokal, dan blok pengesahan resmi.

---

## 1. Komponen Utama

| Komponen | Kegunaan |
| :--- | :--- |
| `DocumentStudio.svelte` | **Wrapper siap pakai** tingkat tinggi dengan header dinamis, status sinkronisasi cloud, auto-recovery draf lokal, modal shortcut papan ketik, modal blok pengesahan/tanda tangan, modal penataan halaman, dan status bar statistik teks. |
| `RichTextEditor.svelte` | Komponen editor inti tingkat rendah yang mendukung mode `document` (A4 sheet canvas) dan mode `standard` (form ribbon). |
| `EditorDocumentToolbar.svelte` | Floating pill toolbar dokumen dengan dropdown gaya teks, jenis huruf, stepper ukuran, warna teks, stabilo, tabel, perataan, dan asisten AI. |
| `EditorStandardToolbar.svelte` | Ribbon toolbar klasik bertingkat untuk form atau artikel blog. |
| `EditorImageFloatingBar.svelte` | Menu terapung kontekstual untuk pengaturan tata letak gambar (sebaris, bungkus teks, pisah teks, di belakang/depan teks) serta takarir (*caption*). |
| `EditorShortcutsModal.svelte` | Dialog modal bantuan pintasan papan ketik cepat (*Cheat Sheet* via `Ctrl+/`). |
| `EditorSignatureModal.svelte` | Modal pembuat blok pengesahan resmi pejabat (1 pihak atau 2 pihak) dengan QR Code verifikasi keaslian naskah. |

---

## 2. Fitur Power-User & Keandalan Editor

### A. Auto-Recovery Draf Darurat Lokal
- **Ketahanan Offline**: Dokumen secara otomatis dicadangkan ke `localStorage` perangkat setiap 3 detik secara berkala (*debounced*).
- **Deteksi Otomatis**: Jika sesi browser terputus tiba-tiba atau komputer mati mendadak, pengguna akan disambut oleh bilah banner darurat di bagian atas layar:
  *"Ditemukan draf darurat di perangkat ini (14:35). [Pulihkan Draf] [Abaikan]"*.
- **Pembersihan Bersih**: Begitu dokumen berhasil disimpan ke server melalui `onSave`, draf cadangan darurat otomatis dibersihkan dari penyimpanan lokal.

### B. Dialog Pintasan Papan Ketik (`Ctrl + /`)
- Pengguna dapat menekan `Ctrl+/` (atau `Cmd+/` di macOS) kapan saja saat menyunting naskah untuk membuka modal panduan shortcut.
- Mencakup kategori: Pemformatan Teks, Paragraf & Perataan, Alat Dokumen & Tata Letak, serta Kolaborasi.

### C. Blok Pengesahan Resmi Pejabat & QR Code Verifikasi
- Pengguna dapat menyisipkan blok tanda tangan resmi pejabat melalui ikon `FileBadge` di header atau memanggil `studioRef.openSignatureModal()`.
- Mendukung dua tata letak resmi:
  - **1 Pihak (Sisi Kanan)**: Standar SK, Surat Keputusan, Laporan Tahunan.
  - **2 Pihak (Kiri & Kanan)**: Standar MoU, Kontrak Kerja, Perjanjian Kerjasama (PKS).
- Dilengkapi kotak verifikasi QR Code keaslian dokumen bergaris putus-putus resmi (*Certified Digital Signature*).

### D. Cetak Presisi Tinggi (`@media print` CSS)
- Menggunakan aturan CSS cetak teroptimasi di `editor.css`.
- Secara otomatis menyembunyikan header, navbar, ribbon, toolbar floating, status bar, dan panel samping saat jendela cetak (`Ctrl+P` atau tombol Cetak) terbuka.
- Mencegah tabel dan baris teks terpotong di tengah lembar (*page-break-inside: avoid;*).
- Lembar naskah dicetak 100% bersih di atas latar putih murni dengan margin cm riil.

---

## 3. Cara Penggunaan di Modul Lain

### A. Penggunaan Dasar (`DocumentStudio`)

```svelte
<script lang="ts">
  import { DocumentStudio } from '$lib/components/editor';

  let content = $state('<p>Isi naskah dokumen...</p>');
  let title = $state('Surat Keputusan Rektor Nomor 05/2026');
  let saveStatus = $state<'saved' | 'saving' | 'unsaved'>('saved');

  async function handleSave(newContent: string) {
    saveStatus = 'saving';
    try {
      await fetch('/api/v1/documents/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content: newContent })
      });
      saveStatus = 'saved';
    } catch {
      saveStatus = 'unsaved';
    }
  }
</script>

<DocumentStudio
  documentId="sk-rektor-05-2026"
  bind:value={content}
  bind:documentTitle={title}
  badgeText="Draf Keputusan"
  backUrl="/documents"
  {saveStatus}
  onSave={handleSave}
/>
```

---

### B. Kustomisasi Header & Tombol Aksi Tambahan

```svelte
<DocumentStudio
  bind:value={content}
  bind:documentTitle={title}
  badgeText="Proposal"
  backUrl="/proposals"
  onSave={(val) => console.log('Simpan draf:', val)}
>
  {#snippet headerActions()}
    <button
      type="button"
      onclick={() => alert('Diajukan ke reviewer!')}
      class="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 shadow-xs cursor-pointer"
    >
      <span>Ajukan Review</span>
    </button>
  {/snippet}
</DocumentStudio>
```

---

## 4. Referensi Properti `DocumentStudio`

### Props & Binding

| Prop | Tipe | Nilai Awal | Keterangan |
| :--- | :--- | :--- | :--- |
| `documentId` | `string` | `'default'` | Identifier unik dokumen untuk memisahkan cache auto-recovery lokal. |
| `value` | `string` | `''` | Konten naskah HTML dokumen (**mendukung two-way binding**). |
| `documentTitle` | `string` | `'Dokumen Baru'` | Judul naskah dokumen di header (**mendukung two-way binding**). |
| `badgeText` | `string` | `'Draf'` | Teks badge status di sebelah judul dokumen. |
| `isReadOnly` | `boolean` | `false` | Menonaktifkan mode penyuntingan (hanya-baca). |
| `isSaving` | `boolean` | `false` | Indikator proses penyimpanan sedang berjalan. |
| `saveStatus` | `'saved' \| 'saving' \| 'unsaved' \| 'error'` | `'saved'` | Status sinkronisasi cloud yang ditampilkan pada header. |
| `enableAutoRecovery` | `boolean` | `true` | Mengaktifkan pencadangan darurat otomatis ke `localStorage`. |
| `backUrl` | `string` | `undefined` | URL tombol kembali (ikon panah kiri). |
| `showStatusBar` | `boolean` | `true` | Menampilkan bar status bawah (halaman, kata, karakter, dan waktu baca). |
| `layoutSettings` | `ChapterLayoutSettings` | *Standar A4* | Pengaturan tata letak lembar halaman (**mendukung two-way binding**). |
| `placeholder` | `string` | `'Mulai menulis...'` | Teks panduan saat lembar masih kosong. |
| `commentsCount` | `number` | `0` | Jumlah komentar aktif jika mengaktifkan fitur kolaborasi. |

---

## 5. Public Methods (via `bind:this`)

```svelte
<script lang="ts">
  import { DocumentStudio } from '$lib/components/editor';
  let studioRef: ReturnType<typeof DocumentStudio>;
</script>

<DocumentStudio bind:this={studioRef} bind:value={content} />
```

Daftar metode:
- `getHtml(): string`: Mengambil kode HTML penuh dari naskah.
- `getText(): string`: Mengambil teks polos tanpa tag HTML.
- `getJSON(): any`: Mengambil pohon AST JSON Tiptap.
- `focus(): void`: Mengarahkan fokus kursor ke editor.
- `insertContent(html: string): void`: Menyisipkan teks/HTML pada posisi kursor.
- `openPageSetup(): void`: Membuka modal dialog penataan halaman.
- `openExport(): void`: Membuka modal dialog ekspor berkas.
- `openShortcuts(): void`: Membuka modal panduan pintasan papan ketik.
- `openSignatureModal(): void`: Membuka modal sisipkan blok pengesahan resmi.
- `print(): void`: Memicu dialog cetak peramban berpresisi tinggi.
