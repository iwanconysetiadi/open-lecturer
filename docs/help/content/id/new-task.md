---
id: new-task
order: 9
category: workspaces
route: /guid
title: Percakapan baru
summary: 'Composer sambutan: pilih asisten dan proyek, atur model dan skill, lalu kirim pesan pertama.'
keywords:
  - new chat
  - send
  - model
  - permission
  - skills
  - mcp
  - project
  - prompt
---

Tombol **New Chat** dan composer di Beranda membuka halaman sambutan. Ini titik awal percakapan baru.

- Pilih preset provider di atas composer, atau asisten dari baris **Pilih asisten** di bawahnya.
- Pill workspace memilih folder proyek. Tanpanya, percakapan berjalan tanpa berkas proyek.
- Composer menerima prompt; `/` membuka perintah dan `@` mereferensikan berkas.
- Baris aksi mengatur model, thought level (agent ACP), mode izin, berkas, skill, dan server MCP.
- Contoh prompt muncul setelah Anda memilih asisten.
- Tombol kirim membuat percakapan dan membuka ruang kerja di samping chat.

Saat Anda datang dari ruang kerja, studio, panel Zotero, atau tugas terjadwal, halaman ini mungkin sudah terisi asisten, proyek, atau prompt.

## Memilih asisten

Halaman ini punya dua baris chip. Baris kecil di atas composer mencantumkan preset provider; baris **Pilih asisten** di bawahnya mencantumkan asisten terkonfigurasi beserta peran dan avatarnya. **More** membuka sisa daftar yang panjang, dan kotak pencarian muncul saat daftar cukup panjang untuk dipindai.

Hanya asisten yang aktif yang tampil di sini. Aktifkan atau urutkan ulang di halaman Assistants.

## Proyek dan berkas

Pill workspace di bawah composer bertuliskan **Work in a project** saat belum ada folder yang dipilih. Pilih folder terbaru atau telusuri folder lain; pill lalu menampilkan nama proyek, dan **×** mengeluarkan proyek dari percakapan ini. Pilih proyek saat tugas akan menghasilkan atau mengubah berkas.

## Kontrol composer

Baris aksi di bawah input mengubah pengaturan untuk percakapan ini saja:

- **Model** — pilih model lain yang aktif untuk asisten.
- **Thought level** — tersedia untuk agent ACP yang mengeksposnya.
- **Permission** — pilih mode izin untuk run ini.
- **Add files** — unggah dari perangkat atau pilih dari proyek.
- **Skills** — aktifkan atau nonaktifkan skill untuk percakapan ini.
- **MCP** — aktifkan atau nonaktifkan server MCP untuk percakapan ini.

## Pola prompt

- **Menghasilkan**: "Buat deck kuliah 10 slide dari catatan ini untuk mahasiswa tahun pertama."
- **Mengubah**: "Ubah transkrip ini menjadi ringkasan terstruktur berisi keputusan dan action item."
- **Memeriksa**: "Tinjau bagian manuskrip ini untuk klaim tanpa dukungan dan daftar setiap masalah beserta perbaikannya."
- **Menganalisis**: "Periksa CSV ini, jelaskan kolomnya, dan usulkan tiga plot yang berguna."

## Setelah mengirim

Percakapan baru langsung terbuka. Panel ruang kerja menampilkan berkas yang dihasilkan, pratinjau, aktivitas, atau perubahan kode tergantung pekerjaannya. Anda bisa mengedit prompt di chat, melampirkan berkas lain, atau mengganti model. Jika tugas terlalu luas, kirim follow-up yang mempersempit cakupan daripada memulai ulang.
