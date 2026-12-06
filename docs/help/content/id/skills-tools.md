---
id: skills-tools
order: 25
category: settings
route: /settings/skills
title: Tool dan server MCP
summary: Hubungkan layanan eksternal ke asisten melalui MCP.
---

Tools menghubungkan server MCP agar asisten bisa memakai layanan eksternal.

- Buka Settings, Tools. Halaman ini menampilkan server yang dikonfigurasi dan statusnya.
- Tambah server secara manual, atau impor konfigurasi JSON.
- Status loaded berarti server tersedia; failed perlu perhatian; unsupported berarti lingkungan ini tidak bisa menjalankannya.
- Buka server untuk memeriksa tool dan statusnya.
- Server MCP yang dimuat muncul di panel percakapan dan bisa diaktifkan per asisten di Default Configuration, MCP.

Perubahan berlaku untuk pekerjaan baru. Jika server gagal, periksa perintah, argumen, dan environment variable-nya, lalu hubungkan ulang. Untuk skill, lihat artikel Skill.

## Tab Skills Hub

- **Custom** — skill yang Anda impor.
- **Official** — skill bawaan dan yang disuntikkan otomatis.
- **Assistant skills** — skill yang dimiliki tiap asisten.
- **Activity map** — rencana aktivitas ke spesialis.

## Mengimpor skill

Gunakan **Add Skill → Import Skills** untuk folder atau zip, atau **Add via chat** agar asisten membantu. Importer membutuhkan `SKILL.md` dan menerapkan batas ukuran. Impor dengan nama sama menimpa skill lama. Import history menjelaskan paket yang ditolak.

## Tools dan MCP

Settings → Tools mengelola server MCP. Tambah server manual atau impor konfigurasi JSON. Status **loaded** berarti tool tersedia; **failed** perlu perhatian; **unsupported** berarti lingkungan tidak bisa menjalankannya. Server yang dimuat muncul di panel percakapan dan bisa diaktifkan per asisten.

## Pengaktifan per asisten

Skill dan server MCP tidak otomatis global. Pasang di **Assistants → Default Configuration**. Skill atau server yang terpasang tetapi tidak dipasangkan tidak akan muncul di percakapan asisten tersebut.

## Pemecahan masalah

- Skill tidak muncul: pastikan terpasang pada asisten.
- MCP gagal: periksa command, argumen, dan environment server.
- Tool tidak muncul: pastikan status server loaded dan tool aktif.
- Perubahan belum terlihat: mulai percakapan baru; skill dan tool dimuat saat percakapan dimulai.
