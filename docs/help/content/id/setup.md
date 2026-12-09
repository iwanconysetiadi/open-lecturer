---
id: setup
order: 4
category: start
route: /settings/model
title: Menyiapkan model, agent, dan skill
summary: 'Tiga lapisan di balik setiap asisten: provider dan model, runtime agent, serta skill.'
keywords:
  - setup
  - install
  - configure
  - provider
  - agent
  - skill
  - persiapan
---

Asisten hanya bekerja bila tiga lapisan tersedia: provider model, runtime agent, dan skill yang bisa dipakainya.

- Provider dan model: hubungkan provider LLM, tambahkan modelnya, lalu aktifkan model yang ingin dipakai. Lihat Provider dan model.
- Runtime agent: pasang atau deteksi runtime lokal yang menjalankan pekerjaan, uji koneksinya, dan perbaiki bila perlu. Lihat Agent.
- Skill: impor paket instruksi dan pilih skill yang boleh dipakai tiap asisten. Lihat Skill.
- Asisten: menggabungkan engine, model, skill, tool, dan instruksi. Lihat Asisten.
- Tool: tambahkan server MCP bila asisten membutuhkan layanan eksternal.

Setelah tiap lapisan, jalankan percakapan uji singkat. Perubahan model dan engine berlaku untuk percakapan baru.

## Tiga lapisan

Asisten yang berfungsi membutuhkan tiga lapisan:

1. **Provider dan model** — endpoint LLM dan model yang diaktifkan.
2. **Runtime agent** — proses lokal yang menjalankan pekerjaan.
3. **Skill dan tool** — paket instruksi dan layanan MCP opsional.

Asisten berada di atas lapisan-lapisan ini. Jika salah satu lapisan tidak ada, asisten tidak bisa menyelesaikan tugas.

## Urutan setup yang disarankan

1. Hubungkan provider di **Settings → Model** dan uji satu model.
2. Buka **Settings → Agents**, jalankan **Test Connection**, dan perbaiki runtime bila perlu.
3. Buka **Settings → Skills** dan impor paket skill yang dibutuhkan.
4. Buka **Settings → Tools** hanya jika asisten memerlukan layanan eksternal.
5. Buka **Assistants** dan pastikan engine, model default, skill, serta tool-nya.
6. Mulai percakapan singkat untuk memverifikasi seluruh rangkaian.

## Memverifikasi setup

Percakapan uji yang berhasil akan menampilkan nama model di header, menerima prompt singkat, dan memberi jawaban tanpa error startup. Jika gagal, gunakan kode error dan halaman tempat error muncul untuk menentukan lapisan mana yang harus diperbaiki.

## Mengubah setup nanti

Perubahan model dan engine berlaku untuk percakapan baru. Percakapan lama tetap memakai konfigurasi saat dimulai. Untuk mengubah perilaku default asisten, edit di **Assistants → Default Configuration**.
