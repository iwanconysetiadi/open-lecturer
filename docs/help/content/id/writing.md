---
id: writing
order: 14
category: workspaces
route: /writing
title: Ruang kerja Writing
summary: Buat kerangka, menulis, merevisi, dan menyiapkan manuskrip dengan sitasi.
---

Ruang kerja Writing terbuka di room bersama. Room menetapkan tujuan dan tim; editor tulisan hanya berjarak satu aksi.

## Di editor

- Pilih proyek agar dokumen tersimpan bersama berkas proyek.
- Daftar dokumen menampung beberapa draf. Tambah, ganti nama, atau hapus dokumen.
- Editor menghitung kata dan menyimpan saat Anda mengetik.
- Preview merender Markdown; Outline menampilkan heading; References mencari Zotero dan menyisipkan sitasi sebagai [@key].
- Download mengekspor Markdown dan Copy LaTeX menyalin versi LaTeX dokumen.

Editor paling cocok untuk kontrol langsung. Untuk membuat kerangka atau revisi besar, jalankan brief writing di room lalu tinjau hasilnya.

## Tata letak editor

Editor writing memiliki tiga kolom: dokumen di kiri, editor Markdown di tengah, dan alat pratinjau di kanan. Sisi kanan punya tab **Preview**, **Outline**, dan **References**.

## Dokumen

Dokumen dimiliki oleh proyek yang dipilih. Gunakan **New document** untuk menambah, klik judul untuk berpindah, dan aksi hapus untuk membuangnya. Editor menyimpan saat Anda mengetik dan menampilkan jumlah kata dokumen aktif.

## Sitasi

Tab **References** membaca pustaka Zotero. Cari referensi, lalu pilih **Insert citation** untuk menambahkan key-nya ke draf. Key disimpan sebagai `[@key]`; ekspor LaTeX memakai key yang sama. Jika Zotero belum terhubung, tab menjelaskan cara menghubungkannya.

## Ekspor dan LaTeX

**Download** mengekspor dokumen sebagai Markdown. **Copy LaTeX** menyalin versi LaTeX dokumen yang sama, termasuk judul, bagian, dan daftar referensi. Gunakan LaTeX Studio saat perlu mengompilasi proyek penuh, bukan menyalin fragmen.

## Room atau editor

Mulai dari writing room saat butuh bantuan struktur, argumen, atau revisi besar. Buka editor saat ingin kontrol langsung atas teks. Kedua tampilan memakai dokumen proyek yang sama.

## Pemecahan masalah

- Tidak ada dokumen: pastikan proyek yang dipilih benar, lalu buat dokumen.
- Sitasi tidak muncul: hubungkan ulang Zotero dan segarkan tab references.
- Hasil ekspor salah: periksa heading dan list Markdown, karena ekspor LaTeX mengikuti struktur yang sama.

## Referensi tampilan

| Tampilan   | Cocok untuk                | Catatan                   |
| ---------- | -------------------------- | ------------------------- |
| Editor     | Kontrol langsung atas teks | Menyimpan saat mengetik   |
| Preview    | Memeriksa hasil render     | Merender Markdown         |
| Outline    | Memeriksa struktur         | Hanya menampilkan heading |
| References | Menyisipkan sitasi         | Membaca Zotero            |

## Contoh: pass revisi

Buka dokumen, beralih ke Outline untuk memeriksa urutan bagian, lalu gunakan Preview untuk membaca teks hasil render. Sisipkan sitasi dari References, unduh Markdown sebagai cadangan, dan salin LaTeX hanya saat manuskrip siap masuk proyek LaTeX.
