---
id: limitations
order: 30
category: support
title: Keterbatasan saat ini
summary: Kekurangan yang diketahui dan memengaruhi pekerjaan harian.
---

Keterbatasan ini adalah perilaku saat ini, bukan kesalahan penyiapan.

- Template: registry disuntikkan ke konteks team leader saat tim dimulai. Percakapan tunggal memakai template hanya dengan path eksplisit. LaTeX Studio tidak punya aksi Use template sekali klik, jadi salin berkas template ke proyek.
- Tugas terjadwal: hanya berjalan saat komputer terjaga, kecuali Keep awake diaktifkan.
- Tim: tugas terjadwal tim harus tetap berjalan di percakapan tim pemiliknya, sehingga execution mode-nya tidak bisa diubah.
- Zotero: pratinjau PDF read-only. Sitasi bukti memakai offset karakter, dan navigasi halaman serta highlighting belum tersedia. Label akses Discover belum diverifikasi.
- LaTeX: engine lokal harus dipasang; studio tidak menyertakan engine.
- Route parsial: beberapa entri navigasi ditandai parsial dan mungkin belum mencakup semua alur yang direncanakan.
- Pekerjaan berjalan lama: percakapan atau sesi tim bisa berhenti; menghubungkan ulang atau memulai konteks baru mungkin diperlukan.

## Template

Registry template mencapai team leader saat tim dimulai. Percakapan tunggal memakai template hanya dengan path eksplisit. LaTeX Studio tidak menerapkan template terdaftar dengan sekali klik; salin berkasnya ke proyek.

## Penjadwalan

Tugas terjadwal hanya berjalan saat komputer terjaga, kecuali **Keep awake** diaktifkan. Tugas tim harus tetap di percakapan tim pemiliknya, sehingga execution mode-nya tidak bisa diubah.

## Zotero

Pratinjau PDF read-only. Sitasi bukti memakai offset karakter; navigasi halaman dan highlighting belum tersedia. Label akses Discover belum diverifikasi. PDF hasil scan mungkin tidak punya teks terindeks untuk Compare atau Ask Library.

## LaTeX

Engine lokal harus dipasang. Studio tidak menyertakannya. Kompilasi bisa berhasil meski PDF masih menampilkan overfull box atau figure hilang; baca Diagnostics dan periksa output.

## Route parsial

Beberapa entri navigasi ditandai parsial dan mungkin belum mencakup semua alur yang direncanakan. Studio yang direncanakan tetap tersembunyi sampai alurnya berfungsi.

## Data dan compute

Cloud runtime memerlukan upload berkas analisis hasil ekspor. Hasil impor memakai provenance tetapi tidak otomatis direkonsiliasi dengan dataset lokal. Tinjau notebook sebelum dibagikan.

## Pekerjaan berjalan lama

Percakapan atau sesi tim bisa berhenti. Hubungkan ulang atau mulai konteks baru; konteks baru mempertahankan riwayat dan tugas tetapi membuat sesi backend baru.

## Alternatif

Saat alur sekali klik belum ada, gunakan jalur eksplisit: salin berkas template, atur compile root, pilih proyek, atau buka studio dari proyek. Laporkan alur yang hilang beserta halaman dan aksi yang Anda harapkan.
