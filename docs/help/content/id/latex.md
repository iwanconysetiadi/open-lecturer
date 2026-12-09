---
id: latex
order: 16
category: studios
route: /latex
title: LaTeX Studio
summary: Edit sumber LaTeX, kompilasi dengan engine lokal, dan baca diagnostik di samping PDF.
keywords:
  - compile
  - compilation
  - engine
  - xelatex
  - lualatex
  - tectonic
  - latexmk
  - pdf
  - error
  - kompilasi
  - galat
---

LaTeX Studio mengompilasi dengan engine LaTeX lokal. Pasang XeLaTeX, LuaLaTeX, Tectonic, atau latexmk lebih dulu; studio menampilkan petunjuk bila engine tidak ditemukan.

- Pilih proyek dan dokumen, atau buka studio dari proyek.
- Compile root memilih dokumen utama. Saat Anda mengedit berkas yang disertakan, studio tetap mengompilasi root.
- Source mengedit LaTeX; Preview menampilkan PDF; drawer build menampilkan Problems, Warnings, Build log, dan Output.
- Assets mengelompokkan manuscript, references, figures, tables, templates and styles, dan data dari proyek.
- Save menulis perubahan kembali ke proyek; indikator unsaved menandai editan yang belum disimpan.

Tab **Output** di drawer build menampilkan hasil kompilasi. Template tidak diterapkan dengan sekali klik di sini: salin berkas template ke proyek, atau mulai dari proyek yang sudah memakai template tersebut.

## Memilih engine

LaTeX Studio mengompilasi dengan engine lokal. Pasang XeLaTeX, LuaLaTeX, Tectonic, atau latexmk sebelum memakai studio. Jika engine tidak ditemukan, studio menampilkan petunjuk; pasang engine, lalu segarkan daftar engine.

## Compile root dan berkas yang disertakan

Pemilih **Compile root** menentukan dokumen utama. Saat Anda mengedit berkas yang disertakan root, studio tetap mengompilasi root agar output lengkap. Jika membuka berkas included secara langsung, pastikan compile root sebelum menafsirkan error.

## Source, preview, dan diagnostics

Editor source berisi LaTeX. **Preview** menampilkan PDF hasil kompilasi. Drawer build mengelompokkan error di **Problems** dan peringatan di **Warnings**, serta menyimpan **Build log** dan artefak **Output**. Baca error pertama sebelum memperbaiki yang lain; satu package atau kurung kurawal yang hilang bisa memicu error berantai.

## Assets

Asset navigator mengelompokkan proyek menjadi manuscript, references, figures, tables, templates and styles, dan data. Gunakan untuk membuka berkas tanpa mencari di tree, dan untuk memastikan figure atau bibliography berada di dalam proyek.

## Menyimpan dan output

**Save** menulis perubahan kembali ke proyek. Indikator unsaved menandai editan yang belum disimpan. Tab **Output** di drawer build mencantumkan PDF dan berkas bantu yang dihasilkan.

## Pemecahan masalah

- Tidak ada engine: pasang salah satu lalu segarkan.
- Command not found: periksa instalasi engine dan PATH yang dipakai aplikasi.
- Figure hilang: pastikan path relatif terhadap compile root.
- Bibliography hilang: periksa path bibliography dan kompilasi ulang.
- Dokumen salah dikompilasi: set compile root ke berkas utama.
