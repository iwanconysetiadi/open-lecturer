---
id: projects
order: 11
category: workspaces
route: /projects
title: Proyek
summary: Kelompokkan percakapan, berkas, dokumen, dan artefak studio.
keywords:
  - project
  - workspace
  - files
  - archive
  - proyek
  - folder
---

Proyek menyimpan pekerjaan terkait dalam satu tempat. **Projects** menampilkan semua proyek; membuka salah satunya menampilkan halaman detailnya.

- Proyek dibuat saat percakapan ditautkan ke folder workspace.
- Halaman detail punya lima tab: Overview, Activity, Artifacts, Team, dan Settings.
- **Overview** menampilkan percakapan terbaru, artefak terbaru, resource proyek, dan info proyek.
- **Artifacts** mencantumkan semua berkas di root proyek, dengan pencarian.
- **Team** mencantumkan asisten yang pernah bekerja di proyek.
- **Settings** mengulang tipe proyek, path workspace, jumlah folder, dan jumlah percakapan.

Proyek mengingat root-nya, sehingga berkas yang sama tersedia di setiap percakapan terkait.

## Membuat proyek

Buat proyek dengan menautkan percakapan ke folder workspace. Folder itu menjadi root proyek. Satu proyek bisa punya lebih dari satu root; setiap root bisa dibaca dari percakapannya, berguna saat manuskrip memakai figure dari satu folder dan referensi dari folder lain.

Tidak ada formulir "proyek kosong baru": percakapan pertama membentuk proyek, dan percakapan berikutnya bisa bergabung.

## Overview

Tab Overview adalah dasbor proyek:

- **Continue Working** kembali ke percakapan terbaru, atau menawarkan **New conversation** bila proyek belum punya percakapan.
- **Recent Artifacts** menampilkan berkas terbaru, dan daftar berkas proyek terbuka saat diklik.
- **Project Resources** menghitung manuskrip, slide, temuan, dan percakapan.
- **Ask Nora** membuka New task dengan konteks proyek sudah terisi.

Rail kanan mengulang fakta penting: tipe proyek, path workspace, update terakhir, jumlah folder, jumlah berkas, jumlah percakapan, tim, dan root.

## Activity dan artifacts

**Activity** menampilkan riwayat pekerjaan proyek. **Artifacts** mencantumkan semua berkas di bawah root proyek dengan kotak pencarian; gunakan untuk membuka berkas tanpa meninggalkan halaman proyek. Jumlah di atas daftar mencerminkan semua berkas dalam cakupan, bukan hanya baris hasil filter.

Menghapus root tidak menghapus berkas di disk; itu hanya mencabut akses proyek ke folder tersebut melalui aplikasi.

## Team dan settings

**Team** mencantumkan asisten yang pernah ikut dalam percakapan proyek, beserta perannya. Proyek tanpa riwayat tim menjelaskan bahwa asisten muncul setelah percakapan proyek pertama.

**Settings** adalah ringkasan read-only proyek: tipe, path workspace, jumlah folder, dan jumlah percakapan. Rename, arsip, dan hapus dilakukan dari menu proyek di sidebar, bukan di tab ini.

## Menjaga pekerjaan tetap terkumpul

Gunakan proyek untuk apa pun yang akan menghasilkan berkas: manuskrip, deck kuliah, analisis data, atau tinjauan literatur. Untuk pertanyaan singkat tanpa artefak, percakapan mandiri sudah cukup.

## Arsip dan hapus

Mengarsipkan proyek memindahkan percakapannya dari daftar aktif. Pulihkan dari **Settings → Conversation**. Menghapus bersifat permanen dan menghapus percakapan serta tim yang diarsipkan di bawah proyek itu. Berkas workspace proyek di disk tidak dihapus oleh pengarsipan.
