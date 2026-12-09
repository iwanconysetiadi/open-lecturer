---
id: troubleshooting
order: 27
category: support
title: Pemecahan masalah
summary: Masalah umum dan tempat pertama yang perlu diperiksa.
keywords:
  - error
  - fix
  - failed
  - gagal
  - masalah
  - not working
---

Mulai dari halaman yang menunjukkan masalah.

- Tidak ada model atau tidak bisa mengirim: buka Settings, Model, pilih provider dan model, lalu coba lagi. Jika kuota habis, percakapan menawarkan model fallback.
- LaTeX tidak mau kompilasi: pasang XeLaTeX, LuaLaTeX, Tectonic, atau latexmk, segarkan daftar engine, dan baca Problems. Periksa compile root saat mengedit berkas yang disertakan.
- Anggota tim gagal start: ganti modelnya atau hapus, lalu coba lagi. Jika seluruh tim gagal, periksa leader lebih dulu.
- Zotero tidak terhubung: aktifkan Allow other applications on this computer to communicate with Zotero di pengaturan Zotero, lalu hubungkan ulang.
- Tugas terjadwal tidak berjalan: komputer harus terjaga. Periksa status tugas, riwayat run, dan error terakhir.
- Aksi studio gagal: pastikan proyek terbuka dan berkas atau foldernya masih ada.
- Asisten berhenti: gunakan menu aksi untuk menghubungkan ulang, atau mulai konteks baru jika sesi macet.

Pesan error menyertakan kode. Simpan kode, nama halaman, dan langkah yang memicu error saat melaporkan masalah.

## Startup dan autentikasi

- Aplikasi tidak terbuka: periksa tampilan backend startup dan lokasi log yang ditampilkan.
- Login berulang: bersihkan sesi lalu masuk lagi.
- Jendela blank: tutup total dan buka lagi; build renderer lama bisa meninggalkan halaman kosong setelah update.

## Model dan provider

- Tidak ada model: tambahkan provider dan aktifkan model.
- Kuota habis: terima model fallback atau ganti manual.
- 404 atau respons tak terduga: periksa base URL dan protokolnya.
- Health check gagal: verifikasi key, endpoint, dan model ID.

## Agent dan tim

- Agent missing: pasang CLI atau atur launch path.
- Agent offline: periksa autentikasi, dependency, dan environment proxy.
- Anggota tim gagal: ganti modelnya atau hapus, lalu coba lagi.
- Tim idle: buka sesi dan cari pertanyaan yang menunggu di Activity.

## Studio

- LaTeX: pasang engine, segarkan, dan atur compile root.
- Presentation: pastikan deck ada di folder slides proyek dan compile root adalah berkas Beamer utama.
- Data: pastikan delimiter CSV dan kolom numerik; gunakan Compute untuk pekerjaan berat.
- Artefak hilang: pastikan proyek terbuka dan berkasnya masih ada.

## Referensi dan jadwal

- Zotero: aktifkan komunikasi lokal di Zotero, lalu hubungkan ulang.
- Tugas terjadwal tidak jalan: komputer harus terjaga; periksa status dan error terakhir.
- Run terjadwal tumpang tindih: aktifkan queue protection.
- Provider Discover tidak terjangkau: periksa koneksi atau coba provider lain.

## Melaporkan masalah

Sertakan halaman, kode error, langkah yang memicu error, dan apakah masalah berulang di percakapan baru. Jangan sertakan rahasia seperti API key.
