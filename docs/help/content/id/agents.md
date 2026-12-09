---
id: agents
order: 6
category: start
route: /settings/agent
title: Agent
summary: Deteksi, uji, konfigurasi, dan perbaiki runtime lokal yang menjalankan pekerjaan.
keywords:
  - runtime
  - agent
  - cli
  - offline
  - missing
  - login
  - auth
  - repair
  - test connection
---

Agent adalah runtime lokal yang menjalankan pekerjaan asisten. Halaman Agents menampilkan runtime yang terdeteksi dan agent kustom yang Anda tambahkan.

## Agent terdeteksi

- Setiap kartu menampilkan runtime, statusnya, dan asisten yang terikat padanya.
- Test Connection menjalankan pemeriksaan langsung. Online berarti handshake berhasil, bukan berarti Anda sudah login di semua layanan.
- Configure membuka halaman perbaikan agent tersebut.
- Gunakan All, Available, dan Unavailable untuk memfilter, serta kotak pencarian untuk menemukan agent berdasarkan nama.

## Menambah agent kustom

1. Pilih Add custom Agent, lalu Add manually.
2. Atur nama dan avatar.
3. Masukkan perintah yang menjalankan CLI, beserta argumen opsional.
4. Tambahkan environment variable bila CLI membutuhkan API key, base URL, atau proxy.
5. Jalankan Test Connection. Kegagalan CLI berarti perintah tidak bisa dijalankan; kegagalan ACP berarti proses berjalan tetapi handshake protokol gagal.
6. Simpan. Agent kustom muncul di bagian Custom Agents.

## Memperbaiki agent

- Buka Configure dari kartu agent.
- Baca banner diagnostik lebih dulu; banner menyebutkan kemungkinan penyebabnya.
- Setelah pemeriksaan dijalankan, Anda bisa mengatur override launch path, mengedit environment variable, lalu memilih Save & Test.
- Override launch path hanya ditawarkan untuk agent CLI langsung yang missing atau offline, bukan agent yang dijalankan lewat bridge.
- Environment variable memperbaiki API key, base URL, dan proxy, tetapi bukan login OAuth. Login lewat CLI bila autentikasi diperlukan.

Nonaktifkan, edit, atau hapus agent kustom dari kartunya. Menghapus agent tidak menghapus asisten yang memakainya; ganti engine asisten tersebut.

## Arti status

- **Online** — proses berjalan dan handshake protokol berhasil.
- **Needs Sign-in** — runtime terpasang tetapi membutuhkan langkah autentikasi sebelum bisa berjalan.
- **Offline** — proses ada tetapi handshake gagal, sering karena autentikasi, dependency hilang, atau proxy.
- **Missing** — perintah tidak ditemukan di path yang diharapkan.
- **Unchecked** — runtime belum diperiksa.

Online tidak selalu berarti sudah login. Sebagian CLI menyelesaikan handshake sebelum meminta autentikasi, lalu gagal pada permintaan nyata pertama.

## Asisten yang terikat

Setiap kartu agent mencantumkan asisten yang memakainya. Buka asisten tersebut untuk mengganti engine atau default-nya. Menghapus agent tidak menghapus asistennya; pindahkan dulu engine asistennya.

## Repair atau reinstall

Gunakan **Configure** saat runtime terpasang tetapi tidak bisa start. Halaman repair menawarkan override launch path dan environment variable, lalu **Save & Test**. Reinstall CLI saat executable hilang atau rusak; override path tidak bisa memperbaiki binary yang tidak ada.

## Field agent kustom

- **Command** — executable yang menjalankan CLI.
- **Arguments** — flag opsional saat startup.
- **Environment** — API key, base URL, atau pengaturan proxy.
- **Advanced JSON** — override khusus runtime seperti direktori skill atau kemampuan side question.

## Checklist

1. Test Connection mencapai status yang diketahui.
2. Error missing/offline dijelaskan oleh pesan diagnostik.
3. Asisten terkait menampilkan engine yang benar.
4. Percakapan singkat berjalan dan memberi jawaban.

## Status sekilas

| Status        | Arti                                             | Aksi berikutnya                     |
| ------------- | ------------------------------------------------ | ----------------------------------- |
| Online        | Proses berjalan dan handshake berhasil           | Jalankan percakapan singkat         |
| Needs Sign-in | Runtime ditemukan, perlu langkah autentikasi     | Login lewat CLI, lalu uji ulang     |
| Offline       | Proses ada tetapi handshake gagal                | Periksa auth, dependency, dan proxy |
| Missing       | Perintah tidak ditemukan di path yang diharapkan | Pasang CLI atau atur launch path    |
| Unchecked     | Belum diperiksa                                  | Jalankan Test Connection            |

## Contoh: memperbaiki CLI lokal

Kartu menampilkan **Missing**. Buka **Configure**, set launch path ke binary yang terpasang, lalu pilih **Save & Test**. Jika path benar tetapi hasilnya **Offline**, CLI ditemukan tetapi tidak bisa terhubung; periksa autentikasi dan environment variable sebelum mengubah path lagi.
