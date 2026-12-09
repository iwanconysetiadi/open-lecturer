---
id: tutorial-template-project
order: 38
category: tutorials
route: /settings/templates
title: Dari template ke proyek LaTeX terkompilasi
summary: Daftarkan template, mulai proyek dari berkasnya, atur compile root, dan hasilkan PDF bersih.
---

## Yang Anda butuhkan

- Folder template yang sudah bisa dikompilasi, dengan main file dan style file.
- Engine LaTeX lokal: XeLaTeX, LuaLaTeX, Tectonic, atau latexmk.
- Folder proyek untuk dokumen baru.

## Langkah

1. Buka **Settings → Templates** dan pilih **Add template**.
2. Daftarkan folder template, pilih kategori, dan set entrypoint ke main file yang sebenarnya.
3. Jadikan template default untuk kategori itu jika ingin dipakai saat tidak ada template eksplisit.
4. Buat proyek dan salin berkas template ke workspace proyek, atau mulai dari proyek yang sudah memakai template.
5. Buka **LaTeX Studio** dari proyek.
6. Set **Compile root** ke dokumen utama.
7. Buka **Assets** dan pastikan manuscript, references, figures, tables, serta style file berada di dalam proyek.
8. Kompilasi. Baca **Problems** dari error pertama. Perbaiki error paling awal sebelum yang berikutnya.
9. Simpan proyek dan periksa tab **Output** di drawer build untuk PDF.
10. Buka PDF dan verifikasi figure, referensi, serta tata letak halaman.

## Yang diharapkan

- Registry template mengingat path; tidak menyalin berkas.
- LaTeX Studio tidak menerapkan template terdaftar dengan sekali klik. Salin berkasnya atau mulai dari proyek yang sudah memakainya.
- Kompilasi bisa berhasil meski PDF masih punya masalah tata letak. Drawer build dan PDF sama-sama penting.

## Checklist

- Folder template sudah bisa dikompilasi sebelum didaftarkan.
- Entrypoint cocok dengan nama berkas sebenarnya.
- Proyek berisi semua style, figure, dan bibliography.
- Compile root adalah berkas utama.
- Problems tidak punya error yang belum terselesaikan.
- PDF output terbuka dan referensinya resolve.

## Jika ada masalah

- **Tidak ada engine**: pasang salah satu dan segarkan daftar engine.
- **File not found**: periksa path relatif terhadap compile root.
- **Citation undefined**: periksa path bibliography dan kompilasi lagi.
- **Dokumen salah**: ganti compile root.
- **Figure hilang**: pastikan figure berada di proyek dan path-nya benar.
