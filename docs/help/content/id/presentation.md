---
id: presentation
order: 17
category: studios
route: /presentation
title: Presentation Studio
summary: Bangun deck, edit slide dan catatan, presentasikan, lalu ekspor PDF atau PPTX.
---

Presentation Studio mengubah kerangka menjadi deck.

- Slides adalah editor visual; Beamer source adalah sumber LaTeX.
- Atur judul deck dan audiens, lalu tambahkan slide. Setiap slide punya layout, judul, isi bullet, dan catatan pembicara.
- Layout mencakup title, content, dan section.
- Geser slide ke atas atau ke bawah, atau hapus.
- Preview menampilkan deck; Present menjalankan presentasi layar penuh.
- Export PDF dan Export PPTX menghasilkan berkas yang bisa dibagikan.
- Regenerate from slides membangun ulang sumber Beamer; Detached berarti sumber memiliki editan yang tidak lagi cocok dengan slide.

Impor berkas Beamer yang sudah ada didukung dari folder slides proyek.

## Menyiapkan deck

Atur judul deck dan audiens lebih dulu. Judul dipakai di deck hasil ekspor; audiens memandu seberapa banyak konteks yang dibutuhkan tiap slide. Tambahkan slide dari tab Slides dan pilih layout untuk masing-masing.

## Slide dan catatan

Setiap slide punya layout, judul, isi bullet, dan catatan pembicara. Layout mencakup title, content, dan section. Gunakan aksi geser untuk mengurutkan ulang dan hapus untuk membuang slide. Catatan pembicara ikut diekspor dan tidak tampil di slide.

## Sumber Beamer

**Beamer source** menampilkan LaTeX yang dihasilkan. **Regenerate from slides** membangunnya ulang setelah edit slide. **Detached** berarti source punya editan yang tidak lagi cocok dengan tampilan slide; tentukan sumber mana yang benar sebelum ekspor.

## Present dan ekspor

**Preview** menampilkan deck di studio. **Present** menjalankan presentasi layar penuh. **Export PDF** dan **Export PPTX** menghasilkan berkas yang bisa dibagikan. Periksa font dan figure setelah ekspor, terutama jika deck memakai package LaTeX khusus.

## Mengimpor deck yang ada

Studio bisa mengimpor berkas Beamer dari folder slides proyek. Impor adalah titik awal: tinjau slide yang dihasilkan, lalu edit di editor visual atau lanjutkan di sumber Beamer.

## Referensi layout

| Layout  | Untuk                       | Berisi                      |
| ------- | --------------------------- | --------------------------- |
| Title   | Pembuka atau pembuka bagian | Judul dan subjudul opsional |
| Content | Slide pengajaran normal     | Judul, bullet, dan catatan  |
| Section | Transisi antar bagian       | Label bagian dan catatan    |

## Contoh: kuliah 45 menit

Rencanakan tiga bagian dengan slide section sebelum masing-masing. Taruh klaim utama di judul slide dan penjelasannya di catatan. Tambahkan paling banyak satu figure per slide konten; jika satu slide butuh tiga figure, pecah menjadi tiga slide.
