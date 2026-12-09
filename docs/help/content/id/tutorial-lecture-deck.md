---
id: tutorial-lecture-deck
order: 33
category: tutorials
route: /presentation
title: Dari kerangka ke deck kuliah
summary: Ubah kerangka menjadi deck Beamer, kompilasi, dan ekspor PDF.
---

## Yang Anda butuhkan

- Kerangka, bab, atau catatan.
- Audiens dan batas waktu.
- Proyek dengan folder `slides`, dan engine LaTeX lokal (XeLaTeX, LuaLaTeX, Tectonic, atau latexmk).

## Langkah

1. Letakkan deck di folder `slides` proyek sebagai `slides/main.tex`, atau minta asisten di percakapan proyek menyusun berkas Beamer di sana.
2. Tulis judul, penulis, dan tanggal di preamble, lalu tambahkan blok `\section` dan `\begin{frame}`. Jaga satu ide per frame.
3. Gunakan frame `\section` untuk transisi, bukan menutupi konten yang hilang.
4. Taruh poin di frame dan penjelasannya di `\note{}`. Catatan membawa detail; slide membawa struktur.
5. Tambahkan figure yang dibutuhkan audiens ke pohon folder yang sama, dan rujuk dengan path relatif terhadap compile root.
6. Buka **Presentation Studio**, pilih proyek, dan pastikan Compile root adalah `slides/main.tex`.
7. Pilih engine dan pilih **Compile**. Baca error pertama di Problems sebelum memperbaiki error berikutnya.
8. Saat build berhasil, tinjau PDF di Preview. Gunakan kontrol zoom dan layar penuh untuk memeriksa luapan teks dan posisi figure.
9. Unduh PDF dari Preview, atau buka folder workspace untuk membagikan berkas proyek.
10. Periksa PDF di mesin lain: font, path figure, dan frame yang meluber adalah masalah yang paling sering muncul.

## Yang diharapkan

- Presentation Studio mengedit sumber Beamer; tidak ada editor slide visual.
- Compile menyimpan editan tertunda lebih dulu, sehingga PDF selalu sesuai sumber yang Anda lihat.
- Setiap kompilasi adalah snapshot; perubahan setelah kompilasi tidak masuk ke PDF yang diunduh.

## Checklist

- Satu ide per frame.
- Setiap frame punya judul yang menyatakan poinnya.
- `\note{}` menjelaskan bukti, bukan mengulang bullet.
- Figure punya sumber dan label yang terbaca.
- Deck muat dalam batas waktu.
- PDF terbuka di mesin lain.

## Jika ada masalah

- **Tidak ada berkas .tex Beamer**: deck tidak ada di folder `slides` proyek, atau berkasnya tidak memakai `\documentclass{beamer}`.
- **Build gagal**: buka Problems, mulai dari error pertama, dan periksa berkas serta barisnya.
- **Teks meluber**: kurangi jumlah bullet, pecah frame, atau perkecil font untuk frame itu.
- **Figure hilang saat ekspor**: periksa path figure dan pastikan berkasnya berada di dalam proyek.
