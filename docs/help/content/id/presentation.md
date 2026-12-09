---
id: presentation
order: 17
category: studios
route: /presentation
title: Presentation Studio
summary: Edit sumber Beamer, kompilasi dengan engine lokal, lalu tinjau PDF dan diagnostiknya.
keywords:
  - beamer
  - slides
  - deck
  - presentation
  - compile
  - pdf
  - pptx
  - slide
  - presentasi
---

Presentation Studio adalah sisi Beamer dari ruang kerja LaTeX. Studio ini mengedit berkas `.tex` di folder `slides` proyek Anda dan mengompilasinya dengan engine LaTeX lokal.

- Pilih proyek, lalu pilih dokumen dari folder slides.
- Compile root memilih berkas Beamer utama. Studio mencari `\documentclass{beamer}` dan memprioritaskan `main.tex`, `slides.tex`, lalu `presentation.tex`.
- Engine memilih engine lokal. Pasang XeLaTeX, LuaLaTeX, Tectonic, atau latexmk lebih dulu.
- Source berisi LaTeX Beamer; Preview menampilkan PDF hasil kompilasi.
- Compile membangun deck. Problems, Warnings, Build log, dan Output ada di drawer build di bawah pratinjau.
- Tombol Slides di bar atas menampilkan atau menyembunyikan navigator folder slides.
- Studio ini tidak punya editor slide visual. Edit sumber Beamer langsung, lalu kompilasi.

## Memilih proyek dan dokumen

Buka Presentation Studio dari proyek, atau pilih proyek di bar atas. Selector Document menampilkan berkas `.tex` di folder `slides`. Buka berkas yang berisi slide yang ingin diubah; gunakan navigator folder slides untuk berpindah berkas tanpa meninggalkan studio.

## Compile root dan berkas yang disertakan

Studio memindai folder slides untuk berkas yang memakai `\documentclass{beamer}` dan mengisinya ke selector Compile root. Biarkan compile root pada deck utama saat Anda mengedit berkas yang disertakan, agar output tetap lengkap. Jika tidak ada berkas Beamer, studio menjelaskan bahwa folder slides tidak berisi berkas `.tex` Beamer.

## Source, pratinjau, dan build

Source adalah editor LaTeX dengan syntax highlighting. Preview menampilkan PDF setelah kompilasi berhasil dan menyediakan zoom, layar penuh, dan unduh. Compile menyimpan editan yang tertunda lebih dulu, sehingga PDF sesuai dengan sumber yang Anda lihat.

## Problems dan diagnostik

Drawer build mengelompokkan error di Problems, peringatan di Warnings, serta menyimpan Build log dan artefak Output. Pilih diagnostik untuk melompat ke barisnya bila error berasal dari berkas yang terbuka. Baca error pertama sebelum memperbaiki error berikutnya; package atau kurung kurawal yang hilang sering memicu rentetan error.

## Folder slides

Tombol Slides membuka atau menutup navigator folder slides di samping editor. Navigator menampilkan berkas di bawah `slides` agar Anda bisa membuka berkas `.tex` lain atau memastikan figure dan berkas style berada di tempat yang benar. Hanya berkas `.tex` yang terbuka di editor.

## Mengimpor deck yang ada

Gunakan aksi sumber proyek di bar atas untuk mengimpor berkas `.tex`. Impor hanyalah titik awal: tinjau preamble Beamer, tema, dan path `\input`, lalu kompilasi sekali sebelum mengedit konten.

## Pemecahan masalah

- **Tidak ada berkas .tex Beamer**: pindahkan atau buat deck di folder `slides` proyek.
- **Tidak ada engine**: pasang XeLaTeX, LuaLaTeX, Tectonic, atau latexmk, lalu refresh daftar engine.
- **Build gagal**: buka Problems, mulai dari error pertama, dan periksa berkas serta baris yang disebut.
- **Figure atau tema hilang**: pastikan path relatif terhadap compile root dan berkasnya berada di dalam proyek.
- **Dokumen berubah di luar studio**: buka ulang dari navigator slides sebelum mengompilasi.

## Contoh: kuliah 45 menit

Simpan deck di `slides/main.tex` dan letakkan figure di pohon folder yang sama. Susun tiga bagian dengan slide section sebelum masing-masing, kompilasi lebih awal untuk menangkap error tema dan package, lalu gunakan Problems untuk memperbaiki satu error setiap kali. Unduh PDF dari pratinjau saat deck sudah siap.
