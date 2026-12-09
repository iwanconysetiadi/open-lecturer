---
id: faq
order: 39
category: support
title: Pertanyaan yang sering diajukan
summary: Jawaban singkat untuk pertanyaan yang paling sering muncul tentang setup, studio, referensi, tim, dan penjadwalan.
---

## Memulai

**Apakah saya perlu proyek untuk mulai?**
Tidak. Proyek opsional untuk pertanyaan singkat. Gunakan proyek saat pekerjaan akan menghasilkan atau mengubah berkas.

**Di mana berkas saya disimpan?**
Di folder workspace yang Anda pilih saat proyek dibuat. Berkas template tetap di lokasi aslinya; aplikasi hanya mengingat path-nya.

**Apakah aplikasi bisa dipakai offline?**
Pekerjaan lokal, model lokal, dan studio lokal bisa berjalan tanpa jaringan. Handoff cloud dan provider online membutuhkan koneksi.

## Model dan provider

**Mengapa tombol kirim nonaktif?**
Biasanya belum ada model yang dikonfigurasi atau diaktifkan. Periksa **Settings → Model**, lalu pastikan model muncul di picker model default asisten.

**Apa yang terjadi saat kuota habis?**
Percakapan menawarkan model fallback. Anda bisa menerimanya atau mengganti manual. Pekerjaan yang sudah ada tidak hilang.

**Apakah perubahan model memengaruhi percakapan lama?**
Tidak. Perubahan model dan engine berlaku untuk percakapan baru; percakapan lama mempertahankan konfigurasi awalnya.

## Agent dan tim

**Apa arti "online" pada agent?**
Proses berjalan dan handshake protokol berhasil. Itu tidak menjamin semua provider sudah terautentikasi.

**Mengapa anggota tim gagal start?**
Model atau runtime-nya tidak tersedia. Ganti model atau hapus anggota, lalu coba lagi. Jika leader gagal, periksa leader lebih dulu.

**Apakah tim bisa berjalan terjadwal?**
Bisa, tetapi tugas terjadwal harus tetap di percakapan tim pemiliknya, sehingga execution mode-nya tidak bisa diubah.

## Studio dan berkas

**Apakah LaTeX Studio menerapkan template terdaftar?**
Tidak. Salin berkas template ke proyek atau mulai dari proyek yang sudah memakainya. Registry dipakai oleh team leader dan path template eksplisit.

**Mengapa CSV saya hanya satu kolom?**
Delimiter-nya salah. Impor ulang dengan delimiter yang benar dan periksa pemisah desimal.

**Ke mana deck dan report hasil ekspor pergi?**
PDF presentasi diunduh dari Preview di Presentation Studio. Report data disalin sebagai Markdown dari tab Report. Proyek menyimpan berkas sumber dan artefak yang dibuat studio.

## Zotero

**Mengapa Compare tidak menemukan teks?**
Lampirannya mungkin PDF hasil scan tanpa teks terindeks. Periksa lampiran di Zotero atau jalankan OCR lebih dulu.

**Apakah nomor halaman terlihat di sitasi bukti?**
Belum. Bukti memakai offset karakter; navigasi halaman dan highlighting belum tersedia.

## Tugas terjadwal

**Mengapa tugas saya tidak berjalan?**
Komputer mungkin tidur, atau tugas dijeda. Periksa status, error terakhir, dan **Keep awake**.

**Apakah execution mode bisa diubah nanti?**
Tidak. Hapus dan buat ulang tugas jika butuh mode berbeda.

## Pengaturan dan data

**Di mana Help?**
**Settings → Help**, di atas About. Kontennya ditulis dalam Markdown di `docs/help/content`.

**Apakah menghapus item arsip menghapus berkas proyek?**
Menghapus percakapan atau tim yang diarsipkan menghapus item itu. Berkas workspace proyek di disk tidak ikut terhapus.

**Bagaimana mereset preferensi?**
Ubah kembali di halaman pengaturan terkait. Menghapus item arsip adalah aksi destruktif yang perlu hati-hati.
