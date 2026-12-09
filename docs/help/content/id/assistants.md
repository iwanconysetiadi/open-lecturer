---
id: assistants
order: 21
category: collaboration
route: /assistants
title: Asisten
summary: Buat, aktifkan, dan konfigurasi pekerja AI yang Anda ajak bicara.
---

Assistants adalah halaman tingkat atas untuk pekerja AI di aplikasi. Entri di sidebar berlabel **Assistants & Skills**.

- Header punya tiga tab: Enabled, My Assistants, dan Official, masing-masing dengan jumlahnya.
- **Enabled** menampilkan asisten yang bisa dipilih di percakapan; geser untuk mengurutkan ulang daftarnya.
- **My Assistants** menampilkan asisten yang Anda buat atau duplikasi, dengan aksi hapus dan aktifkan.
- **Official** menampilkan asisten bawaan. Sebagian read-only; Anda bisa menduplikasinya dan menyesuaikan salinannya.
- Kotak pencarian memfilter berdasarkan nama, deskripsi, atau engine.
- **Create Assistant** menawarkan pengaturan manual atau bantuan dari asisten ruang kerja; **Add Skill** mengimpor skill tanpa meninggalkan halaman ini.
- Editor mengatur nama, avatar, deskripsi, instruksi, engine, model, skill, server MCP, prompt, dan aturan.
- Engine memilih runtime yang menjalankan asisten. Mengubahnya memperbarui model dan mode izin yang tersedia, dan berlaku untuk percakapan baru.
- Default Configuration mengatur model default, mode izin, thought level, skill, dan server MCP, baik nilai tetap maupun Remember last used automatically.
- Menghapus asisten menghapusnya dari daftar; percakapan yang ada tetap menyimpan riwayatnya.

Asisten berbeda dari agent. Asisten adalah pekerja yang dikonfigurasi; agent adalah runtime-nya. Gunakan Settings, Agents untuk menguji dan memperbaiki runtime.

## Daftar asisten

Tiga tab memisahkan apa yang Anda pakai, apa yang Anda buat, dan apa yang disertakan aplikasi. Kartu menampilkan avatar, model, dan peran. Gunakan kotak pencarian saat daftar bertambah, dan gunakan Enabled agar picker tetap ringkas: hanya asisten yang aktif muncul saat Anda memulai percakapan.

## Membuat asisten

Pilih **Create Assistant**, lalu buat secara manual atau minta asisten ruang kerja memandu Anda. Pembuatan manual meminta nama dan avatar opsional; sisanya bisa diedit nanti. Menduplikasi asisten official adalah cara paling aman untuk mulai dari preset terkelola.

## Bagian editor

Editor terbagi menjadi identity, prompts, engine, default configuration, dan rules. Isi nama dan deskripsi lebih dulu; keduanya tampil di picker. Engine menentukan model dan mode izin yang tersedia.

## Engine dan model

Mengganti engine memperbarui daftar model. Model default dipakai untuk percakapan baru; **Remember last used automatically** mengikuti model yang terakhir Anda pilih. Model tetap lebih baik untuk pekerjaan tim atau tugas terjadwal yang perlu reproducible.

## Default, skill, dan MCP

Default Configuration mengatur mode izin, thought level, skill, dan server MCP. Skill bisa berupa set tetap atau skill bawaan otomatis. Server MCP harus diaktifkan di Settings → Tools sebelum muncul di sini.

## Bawaan versus kustom

Asisten kustom sepenuhnya bisa diedit. Asisten bawaan mempertahankan identitas dan instruksi terkelolanya, tetapi Anda bisa menduplikasinya jika butuh versi dengan konfigurasi berbeda. Gunakan duplikasi daripada mengedit asli saat ingin mempertahankan perilaku default.

## Pemecahan masalah

- Tidak ada model: hubungkan provider di Settings → Model.
- Asisten gagal start: uji engine di Settings → Agents.
- Skill tidak muncul: pastikan skill terpasang pada asisten ini dan aktif di Settings → Skills.
- Tool MCP tidak muncul: periksa status server di Settings → Tools.
