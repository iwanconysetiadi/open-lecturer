---
id: skills
order: 7
category: start
route: /settings/skills
title: Skill
summary: Impor paket skill, periksa isinya, pasang ke asisten, dan petakan aktivitas.
---

Skill adalah paket instruksi yang mengajarkan alur kerja khusus kepada asisten. Buka Settings, Skills.

## Tab

- Custom menampilkan skill yang Anda impor.
- Official menampilkan skill bawaan dan menandai yang disuntikkan otomatis.
- Assistant skills menampilkan skill yang dipasang pada tiap asisten. Filter berdasarkan asisten built-in, generated, atau user, lalu buka asisten untuk memeriksa skill-nya.
- Activity map menghubungkan aktivitas akademik ke asisten dan skill yang dipakai di tiap langkah. Ini rencana, bukan catatan run yang sudah terjadi.

## Mengimpor skill

1. Pilih Add Skill.
2. Pilih Add via chat agar asisten membantu, atau Import Skills untuk memilih folder, folder induk berisi skill, atau arsip zip.
3. Impor membutuhkan SKILL.md. Ada batas ukuran per berkas dan per skill.
4. Mengimpor skill dengan nama yang sama akan menimpa skill lama.
5. Periksa Import history bila impor ditolak; di sana dijelaskan penyebab dan langkah perbaikannya.

## Memakai skill

- Buka skill kustom untuk melihat deskripsi, berkas, dan asisten yang memakainya. Pasang atau lepas asisten dari halaman detail.
- Di editor asisten, atur Default Configuration, Skills. Biarkan Remember last used automatically, atau pilih set tetap.
- Skill otomatis bawaan disuntikkan secara default; nonaktifkan hanya bila bertabrakan dengan pekerjaan.
- Perubahan berlaku untuk percakapan baru. Menghapus skill tidak mengubah percakapan yang sudah ada.

Jika skill tidak muncul di percakapan, pastikan skill terpasang pada asisten itu, asisten aktif, dan percakapan dimulai setelah perubahan.

## Anatomi skill

Skill adalah folder berisi `SKILL.md` dan berkas pendukung opsional. `SKILL.md` menjelaskan kapan skill berlaku dan apa yang harus dilakukan asisten. Script, template, atau berkas referensi tambahan ikut disalin bersama skill.

## Asal skill

- **Official** — terpasang bersama aplikasi dan diperbarui oleh aplikasi.
- **Custom** — Anda impor dan bisa diedit.
- **Generated** — dibuat asisten atau dari tugas terjadwal yang diubah menjadi skill.

Sumbernya penting: skill official bisa diganti saat update, sedangkan skill custom tetap ada sampai Anda menghapusnya.

## Impor dan pemasangan

Impor folder, folder induk, atau arsip zip. Importer mencari `SKILL.md`, menerapkan batas ukuran, dan menimpa skill dengan nama yang sama. Setelah impor, pasang skill ke asisten di **Assistants → Default Configuration → Skills**.

## Activity map

Activity map menghubungkan aktivitas akademik ke asisten dan skill yang dipakai di tiap langkah. Ini tampilan perencanaan, bukan catatan run yang sudah terjadi. Gunakan untuk melihat spesialis yang diharapkan menangani suatu langkah dan skill yang dibawanya.

## Pemecahan masalah

- Impor ditolak: buka **Import history** dan baca alasannya; penyebab umum adalah `SKILL.md` hilang, berkas terlalu besar, atau symlink.
- Skill tidak tersedia: pastikan terpasang pada asisten dan percakapan dimulai setelah perubahan.
- Konflik skill: nonaktifkan skill otomatis bawaan hanya jika duplikat atau bertentangan dengan skill custom.

## Sumber skill

| Sumber    | Bisa diedit | Ikut update aplikasi | Cocok untuk                                         |
| --------- | ----------- | -------------------- | --------------------------------------------------- |
| Official  | Tidak       | Ya                   | Alur akademik bersama                               |
| Custom    | Ya          | Tidak                | Metode dan gaya rumah Anda                          |
| Generated | Ya          | Tidak                | Mengubah tugas yang terbukti menjadi skill reusable |

## Contoh: skill gaya rumah

Buat skill custom dengan `SKILL.md` yang menyebut jurnal, gaya sitasi, urutan bagian, dan frasa yang dihindari. Pasang ke asisten manuskrip. Di percakapan berikutnya, minta asisten mengikuti skill dan periksa satu bagian; jika hasilnya cocok, simpan skill dan pakai lagi untuk manuskrip berikutnya.
