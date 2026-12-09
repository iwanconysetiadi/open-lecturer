---
id: templates
order: 24
category: settings
route: /settings/templates
title: Template
summary: Daftarkan template dokumen dan pilih default untuk tiap jenis output.
---

Templates mendaftarkan folder template yang sudah ada dan memilih default per kategori.

- Kategorinya books, papers, slides, reports, dan others.
- Add template mencatat nama, kategori, folder template, dan main file atau style file. Berkas tetap di lokasi aslinya.
- Set as default menandai template yang dipakai untuk kategori itu saat tidak ada pilihan eksplisit.
- Remove registration berhenti memakai template tanpa menghapus berkasnya.
- Template contoh di-seed sekali. Jika Anda menghapusnya, template itu tidak muncul lagi saat load berikutnya.

Cara template dipilih: permintaan eksplisit dalam tugas atau template proyek yang sudah ada menang, lalu default yang dikonfigurasi untuk jenis output.

!!! important

    Registry template disuntikkan ke konteks team leader saat tim dimulai. Percakapan tunggal hanya memakai template jika Anda memberi path eksplisit. LaTeX Studio tidak menerapkan template terdaftar dengan sekali klik, jadi salin berkas template ke proyek atau mulai dari proyek yang sudah memakainya.

## Mendaftarkan template

Pendaftaran template mencatat nama, kategori, folder template, dan main file atau style file. Berkas tidak disalin; aplikasi mengingat lokasinya. Daftarkan folder yang sudah berisi template yang berfungsi, bukan arsip zip atau folder induk kosong.

## Kategori dan default

Kategorinya books, papers, slides, reports, dan others. Setiap kategori bisa punya satu default. Default dipakai saat tugas tidak menyebut template dan proyek belum memilikinya.

## Cara template dipilih

1. Path atau permintaan template eksplisit dalam tugas.
2. Template yang sudah ada di proyek.
3. Default yang terdaftar untuk jenis output.

Urutan ini penting saat proyek punya gaya sendiri tetapi Anda juga menetapkan default global. Proyek yang menang.

## Di mana template dipakai

- **Konteks team lead** — registry disuntikkan saat tim dimulai, sehingga leader bisa memilih template untuk pekerjaan.
- **Percakapan tunggal** — template dipakai hanya jika Anda memberi path eksplisit.
- **LaTeX Studio** — studio mengompilasi proyek apa adanya; tidak menerapkan template terdaftar secara otomatis. Salin berkas template ke proyek atau mulai dari proyek yang sudah memakainya.

## Template contoh

Template contoh di-seed sekali. Menghapus contoh menghentikan pemakaian tetapi tidak menghapus berkasnya, dan proses seeding tidak menambahkannya kembali.

## Checklist

1. Folder berisi main file.
2. Entrypoint cocok dengan nama berkas sebenarnya.
3. Kategorinya benar.
4. Ada satu default untuk kategori yang Anda pakai.
5. Tugas tim atau path eksplisit bisa mencapai template.

## Referensi kategori

| Kategori | Output umum                        | Perilaku default              |
| -------- | ---------------------------------- | ----------------------------- |
| Books    | Manuskrip dan bab buku             | Satu template buku default    |
| Papers   | Paper jurnal atau konferensi       | Satu template paper default   |
| Slides   | Deck kuliah, seminar, atau sidang  | Satu template slide default   |
| Reports  | Laporan, proposal, dan deliverable | Satu template laporan default |
| Others   | Gaya atau dokumen yang tidak cocok | Satu template other default   |

## Contoh: paper konferensi

Daftarkan template konferensi di **Papers**, set entrypoint ke berkas `.tex` utama, dan jadikan default untuk papers. Saat tim menulis paper, leader bisa memakai default itu; saat bekerja sendiri, salin berkas template ke proyek dan buka LaTeX Studio.
