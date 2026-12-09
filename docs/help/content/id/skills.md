---
id: skills
order: 7
category: start
route: /settings/skills
title: Skill
summary: Impor paket skill, periksa, pasang ke asisten, dan petakan aktivitas.
keywords:
  - skill
  - import
  - zip
  - SKILL.md
  - custom
  - official
  - activity map
---

Skill adalah paket instruksi yang mengajari asisten alur kerja khusus. Buka Settings, Skills.

## Tab

- **Official** menampilkan skill bawaan yang dikelola aplikasi. Ada juga bagian read-only untuk extension skill dan skill yang diinjeksi otomatis.
- **Custom** menampilkan skill yang Anda impor. Batch manage memilih beberapa skill untuk dihapus.
- **Assistant skills** menampilkan, per asisten, skill yang terpasang. Buka asisten untuk memeriksa skill-nya.
- **Activity map** menghubungkan aktivitas akademik dengan asisten dan skill yang dipakai di tiap langkah. Ini rencana, bukan catatan run yang sudah terjadi.

Header juga punya kotak pencarian, **Import history**, dan **Add Skill**.

## Mengimpor skill

1. Pilih Add Skill, lalu Add via chat agar asisten membantu, atau Import Skills untuk memilih folder, folder induk berisi skill, atau arsip zip.
2. Impor membutuhkan SKILL.md. Batas ukuran per berkas dan per skill berlaku.
3. Mengimpor skill dengan nama yang sama menimpa skill yang ada.
4. Periksa Import history bila impor ditolak; setiap catatan menjelaskan penyebab dan langkah perbaikannya.

Add Skill juga tersedia di halaman Assistants, jadi Anda bisa mengimpor dan memasangnya di satu tempat.

## Memakai skill

- Buka skill untuk melihat deskripsi, berkas, dan asisten yang memakainya. Kartu menampilkan avatar asisten yang memakai skill itu.
- Di editor asisten, atur Default Configuration, Skills. Biarkan Remember last used automatically, atau pilih set tetap.
- Skill bawaan otomatis diinjeksi secara default; nonaktifkan hanya bila bertentangan dengan pekerjaan.
- Perubahan berlaku untuk percakapan baru. Menghapus skill tidak mengubah percakapan yang sudah ada.

Jika skill tidak muncul di percakapan, pastikan skill terpasang pada asisten itu, asistennya aktif, dan percakapan dimulai setelah perubahan.

## Anatomi skill

Skill adalah folder berisi berkas `SKILL.md` dan berkas pendukung opsional. `SKILL.md` menjelaskan kapan skill berlaku dan apa yang harus dilakukan asisten. Skrip, template, atau berkas referensi tambahan ikut disalin bersama skill.

## Asal skill

- **Official** — terpasang bersama aplikasi dan diperbarui aplikasi.
- **Custom** — Anda impor dan bisa diedit.
- **Extension** — disediakan extension yang terpasang dan read-only di sini.
- **Generated** — dibuat asisten atau dari mengubah tugas terjadwal menjadi skill.

Asalnya penting: skill official bisa diganti saat update, sedangkan skill custom bertahan sampai Anda menghapusnya.

## Mengimpor dan memasang

Impor folder, folder induk, atau arsip zip. Importer mencari `SKILL.md`, menegakkan batas ukuran, dan menimpa skill dengan nama yang sama. Berkas tautan dan berkas kebesaran ditolak dengan catatan perbaikan di **Import history**. Setelah impor, pasang skill ke asisten di **Assistants → Default Configuration → Skills**.

## Activity map

Activity map menghubungkan aktivitas akademik dengan asisten dan skill yang dipakai di tiap langkah. Ini tampilan perencanaan, bukan catatan run yang sudah terjadi. Gunakan untuk melihat spesialis mana yang diharapkan menangani suatu langkah dan skill apa yang dibawanya.

## Pemecahan masalah

- Impor ditolak: buka **Import history** dan baca catatan perbaikannya; penyebab umum adalah `SKILL.md` hilang, berkas terlalu besar, berkas tautan, atau nama tidak valid.
- Skill tidak tersedia: pastikan skill terpasang pada asisten, asistennya aktif, dan percakapan dimulai setelah perubahan.
- Konflik skill: nonaktifkan skill bawaan otomatis hanya bila menduplikasi atau bertentangan dengan skill custom.

## Sumber skill

| Sumber    | Bisa diedit | Diperbarui bersama aplikasi | Cocok untuk                                       |
| --------- | ----------- | --------------------------- | ------------------------------------------------- |
| Official  | Tidak       | Ya                          | Alur kerja akademik bersama                       |
| Custom    | Ya          | Tidak                       | Metode dan gaya Anda sendiri                      |
| Extension | Tidak       | Bersama extension           | Alur kerja dari extension yang terpasang          |
| Generated | Ya          | Tidak                       | Mengubah tugas terbukti menjadi skill pakai ulang |

## Contoh: skill gaya rumah

Buat skill custom dengan `SKILL.md` yang menyebut jurnal, gaya sitasi, urutan bagian, dan frasa yang dilarang. Pasang ke asisten manuskrip. Di percakapan berikutnya, minta asisten mengikuti skill dan periksa satu bagian; jika hasilnya sesuai, pertahankan skill dan pakai lagi untuk manuskrip berikutnya.
