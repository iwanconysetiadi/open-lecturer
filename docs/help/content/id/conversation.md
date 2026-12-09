---
id: conversation
order: 10
category: workspaces
title: Ruang kerja percakapan
summary: Chat, hasil kerja, review, dan aktivitas dalam satu tempat.
keywords:
  - chat
  - conversation
  - draft
  - btw
  - focus
  - tabs
  - activity
  - work
---

Percakapan memiliki sisi chat dan sisi ruang kerja. Ruang kerja berubah sesuai pekerjaan.

- Chat menampilkan pesan, pemanggilan tool, dan pertanyaan dari asisten.
- Work menampilkan berkas yang dihasilkan, pratinjau, dokumen, presentasi, notebook, dan diagram.
- Review menampilkan berkas yang berubah dan diff yang bisa diperiksa.
- Activity menampilkan rencana, langkah, skill yang dipakai, dan hal yang perlu perhatian.

## Kontrol yang berguna

- Plan bar melacak langkah yang selesai.
- File explorer mengelola berkas proyek dan perubahan git; terminal menampilkan perintah yang berjalan.
- Focus mode beralih antara tata letak fokus chat dan fokus dokumen.
- Context usage menampilkan token dan biaya sesi; minimap mencari giliran dalam percakapan panjang.
- Draft box menyimpan pesan yang Anda kirim saat asisten masih bekerja.
- Perintah side question, /btw, mengajukan pertanyaan singkat tanpa mengganggu tugas utama.

Composer menerima / untuk perintah, @ untuk berkas, dan @@ untuk percakapan lain.

## Tab ruang kerja

- **Chat** — pesan, pemanggilan tool, pertanyaan, dan composer.
- **Work** — berkas yang dihasilkan, pratinjau, dokumen, deck, notebook, dan diagram.
- **Review** — berkas yang berubah dan diff, bisa diperiksa sebelum diterima.
- **Activity** — rencana, langkah, skill yang dipakai, dan hal yang perlu perhatian.

Tab menunjukkan apa yang sudah dihasilkan percakapan ini. Tugas panjang bisa memenuhi Work dan Activity sebelum jawaban akhir muncul.

## Perintah composer

- `/` membuka perintah.
- `@` mereferensikan berkas di proyek.
- `@@` mereferensikan percakapan lain.
- `↑` / `↓` menelusuri riwayat pesan.
- `Ctrl+Enter` / `Cmd+Enter` menyimpan pesan ke draft box saat asisten masih bekerja.
- `/btw` mengajukan pertanyaan sampingan tanpa mengganggu tugas utama.

## Draft box dan antrean

Pesan yang dikirim saat asisten sibuk menunggu di draft box. Dalam mode otomatis, pesan dikirim setelah balasan saat ini selesai; dalam mode manual, Anda menentukan kapan masing-masing dikirim. Pesan bisa diedit, diurutkan ulang, atau dihapus.

## Konteks, biaya, dan fokus

Context usage menampilkan token, cache read, dan biaya sesi. Minimap mencari giliran dalam percakapan panjang. Focus mode beralih antara tata letak fokus chat dan fokus dokumen.

## Saat percakapan berhenti

Gunakan menu aksi percakapan untuk menghubungkan ulang atau memulai konteks baru. Memulai konteks baru mempertahankan riwayat chat dan tugas, tetapi membuat sesi backend baru.

## Perbandingan tab

| Tab      | Menampilkan                                       | Pakai saat                                 |
| -------- | ------------------------------------------------- | ------------------------------------------ |
| Chat     | Pesan, tool call, pertanyaan, composer            | Anda mengarahkan pekerjaan                 |
| Work     | Berkas, pratinjau, dokumen, deck, notebook        | Anda perlu memeriksa artefak               |
| Review   | Berkas yang berubah dan diff                      | Anda perlu memeriksa perubahan asisten     |
| Activity | Rencana, langkah, skill, hal yang perlu perhatian | Anda perlu memahami progres atau kegagalan |

## Contoh: tugas analisis panjang

Mulai di Chat dan jelaskan dataset serta pertanyaannya. Saat asisten mulai membuat figure, buka Work untuk memeriksa chart. Jika ia mengedit notebook, buka Review untuk melihat perubahannya. Jika berhenti, buka Activity untuk menemukan langkah yang gagal sebelum mengirim follow-up.
