---
id: skills-tools
order: 25
category: settings
route: /settings/tools
title: Tool dan server MCP
summary: Hubungkan layanan eksternal melalui MCP dan aktifkan tool bawaan seperti image generation.
keywords:
  - mcp
  - server
  - json
  - oauth
  - tools
  - image generation
  - tool
---

Tools menghubungkan server MCP dan tool bawaan ke aplikasi. Buka Settings, Tools.

- Bagian server MCP menampilkan server yang dikonfigurasi beserta hasil pemeriksaan terakhirnya.
- **Add MCP** membuka editor server. **Import from JSON** menempelkan konfigurasi `mcpServers`; **One-Click Import** memindai agent yang didukung untuk server yang sudah Anda konfigurasi di tempat lain. **Add via chat** meminta bantuan asisten ruang kerja.
- Buka baris server untuk melihat tool-nya. Aksi di baris menguji koneksi, mengedit konfigurasi, atau menghapus server.
- Server berbasis OAuth menampilkan aksi login di barisnya saat autentikasi diperlukan.
- Server dari extension tampil sebagai baris read-only dan tidak bisa diedit atau dihapus di sini.
- **Image generation** adalah tool bawaan. Aktifkan dan pilih model yang mendukung gambar dan sudah dikonfigurasi di halaman Model.

Server yang dimuat bisa diaktifkan per asisten di **Assistants → Default Configuration → MCP**. Perubahan berlaku untuk percakapan baru.

## Menambah server MCP

Semua aksi tambah berakhir di editor JSON yang sama, jadi Anda bisa menambah satu server atau beberapa sekaligus. Server stdio memakai `command`, `args`, dan `env`; server remote memakai `type` (`sse`, `http`, atau `streamable_http`), `url`, dan `headers` opsional. Bungkus entri dalam objek `mcpServers`.

- **Import from JSON** — tempelkan konfigurasi dari dokumentasi server.
- **One-Click Import** — pilih agent yang terdeteksi seperti Claude atau Codex, tinjau server yang ditemukan di konfigurasinya, lalu impor yang belum ada.
- **Add via chat** — jelaskan server yang Anda butuhkan dan biarkan asisten membantu menulis konfigurasinya.

Server baru atau hasil edit langsung diuji. Jika uji gagal, tinjau command, argumen, environment, dan URL sebelum menyimpan lagi.

## Membaca status

Baris server menampilkan pemeriksaan manual terakhir, bukan status percakapan secara langsung.

- **Centang** — uji terakhir terhubung dan tool tersedia.
- **Silang** — uji terakhir gagal; buka popover status untuk alasannya.
- **Segitiga** — server membutuhkan login OAuth; mulai dari baris tersebut.
- **Info** — server belum diuji.

Menguji server hanya memverifikasi bahwa konfigurasi bisa berjalan dan menampilkan tool. Itu tidak membuktikan percakapan yang sedang berjalan memakainya.

## Tool server

Buka server untuk menampilkan tool dan parameternya. Gunakan daftar ini untuk memastikan tool apa yang bisa dipanggil asisten, dan untuk menelusuri tool yang dilaporkan hilang. Menghapus server menghapus tool-nya dari percakapan baru; percakapan lama tetap menyimpan riwayatnya.

## Image generation

Switch **Image generation** mengaktifkan tool gambar bawaan. Pilih model dari provider yang mendukung gambar; daftar hanya menampilkan model dengan output gambar. Mengaktifkan switch tanpa model yang dikonfigurasi akan ditolak, dan menonaktifkannya menghapus tool dari pekerjaan baru. Konfigurasi provider dan key di **Settings → Model** lebih dulu.

## Pengaktifan per asisten

Server dan tool MCP tidak otomatis global. Pasang di **Assistants → Default Configuration → MCP**. Server yang terpasang tetapi tidak dipasangkan tidak akan muncul di percakapan asisten tersebut.

## Pemecahan masalah

- Server gagal: uji command secara manual, lalu periksa argumen dan environment variable.
- Error OAuth: mulai login dari baris server lalu uji ulang.
- Tool tidak muncul: pastikan uji server lulus, tool tercantum, dan server diaktifkan untuk asisten.
- Image generation tidak tersedia: konfigurasi model yang mendukung gambar di halaman Model, lalu kembali dan pilih model itu.
- Perubahan belum terlihat: mulai percakapan baru; server dan tool dimuat saat percakapan dimulai.
