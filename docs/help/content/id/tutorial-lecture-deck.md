---
id: tutorial-lecture-deck
order: 33
category: tutorials
route: /presentation
title: From outline to lecture deck
summary: Turn a course outline into a slide deck with speaker notes, then present or export it.
---

## Yang Anda butuhkan

- Kerangka, bab, atau catatan.
- Audiens dan batas waktu.
- Proyek, jika deck ingin disimpan bersama berkas mata kuliah.

## Langkah

1. Buka **Presentation** dan atur judul deck serta audiens.
2. Tambahkan slide judul, lalu satu slide per ide utama. Jaga satu ide per slide.
3. Pilih layout tiap slide: title, content, atau section. Gunakan slide section untuk menandai transisi, bukan menutupi konten yang hilang.
4. Taruh poin di kolom konten dan penjelasannya di catatan pembicara. Catatan membawa detail; slide membawa struktur.
5. Tambahkan contoh, figure, atau data yang dibutuhkan audiens. Jika figure belum siap, tinggalkan placeholder dan catat sumbernya.
6. Buka **Preview** dan periksa alurnya. Hapus slide yang mengulang, dan pecah slide yang terlalu padat.
7. Periksa **Beamer source** hanya jika butuh LaTeX kustom. Regenerate from slides setelah mengedit sisi visual.
8. Gunakan **Present** untuk tampilan layar penuh, lalu **Export PDF** atau **Export PPTX** untuk dibagikan.
9. Periksa berkas hasil ekspor: font, posisi figure, dan catatan adalah masalah yang paling sering muncul.

## Yang diharapkan

- Editor visual dan sumber Beamer bisa berbeda. **Detached** berarti source punya editan yang tidak lagi cocok dengan slide.
- Ekspor adalah snapshot; perubahan setelah ekspor tidak ikut.
- Catatan pembicara untuk Anda; tidak ditampilkan saat Present.

## Checklist

- Satu ide per slide.
- Setiap slide punya judul yang menyatakan poinnya.
- Catatan pembicara menjelaskan bukti, bukan mengulang bullet.
- Figure punya sumber dan label yang terbaca.
- Deck muat dalam batas waktu.
- Berkas hasil ekspor terbuka di mesin lain.

## Jika ada masalah

- **Slide dan source tidak cocok**: regenerate from slides atau edit source dan berhenti memakai editor visual.
- **Teks meluber**: kurangi jumlah bullet atau pecah slide.
- **Figure hilang saat ekspor**: periksa path figure dan log ekspor.
