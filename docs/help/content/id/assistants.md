---
id: assistants
order: 21
category: collaboration
route: /assistants
title: Asisten
summary: Buat dan kelola pekerja AI yang Anda ajak bicara.
---

Assistants adalah halaman tingkat atas untuk pekerja AI di aplikasi.

- Daftar menampilkan setiap asisten beserta avatar, model, dan perannya. Asisten bawaan dan kustom dipisahkan.
- Buat atau edit asisten untuk mengatur nama, avatar, deskripsi, instruksi, engine, model, skill, tool MCP, prompt, dan aturan.
- Engine memilih runtime yang menjalankan asisten. Mengubahnya memperbarui model dan mode izin yang tersedia, dan berlaku untuk percakapan baru.
- Default Configuration mengatur model default, mode izin, thought level, skill, dan server MCP. Pilih nilai tetap atau Remember last used automatically.
- Skill bisa berupa set tetap untuk asisten atau skill bawaan otomatis.
- Delete menghapus asisten dari daftar; percakapan yang ada tetap menyimpan riwayatnya.
- Asisten bawaan sebagian read-only. Identitasnya tetap dikelola, tetapi Anda bisa menyesuaikan skill, engine, dan default.

Asisten berbeda dari agent. Asisten adalah pekerja yang dikonfigurasi; agent adalah runtime-nya. Gunakan Settings, Agents untuk menguji dan memperbaiki runtime.

## Daftar asisten

Daftar memisahkan asisten bawaan dan kustom. Kartu menampilkan avatar, model, dan peran. Gunakan pencarian dan filter sumber saat daftar bertambah. Asisten bawaan sebagian read-only; Anda bisa menyesuaikan skill, engine, dan default-nya, tetapi bukan identitas atau instruksi terkelolanya.

## Bagian editor

Editor terbagi menjadi identity, engine, default configuration, prompts, dan rules. Isi nama dan deskripsi lebih dulu; keduanya tampil di picker. Engine menentukan model dan mode izin yang tersedia.

## Engine dan model

Mengganti engine memperbarui daftar model. Model default dipakai untuk percakapan baru; **Remember last used automatically** mengikuti model yang terakhir Anda pilih. Model tetap lebih baik untuk pekerjaan tim atau tugas terjadwal yang perlu reproducible.

## Default, skill, dan MCP

Default Configuration mengatur mode izin, thought level, skill, dan server MCP. Skill bisa berupa set tetap atau skill bawaan otomatis. Server MCP harus diaktifkan di Settings → Tools sebelum muncul di sini.

## Bawaan versus kustom

Asisten kustom sepenuhnya bisa diedit. Asisten bawaan mempertahankan identitas dan instruksi terkelolanya, tetapi Anda bisa menduplikasinya jika butuh versi dengan konfigurasi berbeda. Gunakan duplikasi daripada mengedit asli saat ingin mempertahankan perilaku default.

## Pemecahan masalah

- Tidak ada model: hubungkan provider di Settings → Model.
- Asisten gagal start: uji engine di Settings → Agents.
- Skill tidak muncul: pastikan skill terpasang pada asisten ini.
- Tool MCP tidak muncul: periksa status server di Settings → Tools.
