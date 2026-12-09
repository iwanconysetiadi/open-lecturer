---
id: providers
order: 5
category: start
route: /settings/model
title: Provider dan model
summary: Hubungkan provider LLM, tambahkan model, pilih default, dan uji koneksinya.
keywords:
  - provider
  - api key
  - model
  - quota
  - endpoint
  - base url
  - health
  - token
  - kunci
---

Buka Settings, Model. Halaman ini menampilkan semua provider yang sudah dikonfigurasi.

## Menambah provider

1. Pilih Add Model, lalu Add manually.
2. Pilih platform model, misalnya OpenAI, Anthropic, Gemini, gateway yang kompatibel, atau Custom (OpenAI compatible).
3. Biarkan atau ubah API endpoint. Platform preset mengisi base URL default; tombol reset mengembalikannya.
4. Tempel satu API key. Untuk beberapa key, tulis satu per baris atau pisahkan dengan koma agar aplikasi bisa merotasinya.
5. Ambil daftar model lewat ikon pencarian, atau ketik ID model langsung.
6. Pilih pengaturan vision input dan, untuk model kompatibel OpenAI, request API (Auto, Chat Completions, atau Responses).
7. Konfirmasi untuk menyimpan provider.

## Mengelola model

- Switch pada provider mengaktifkan atau menonaktifkan semua modelnya.
- Buka provider untuk mengaktifkan satu model, mengonfigurasinya, atau menjalankan health check. Titik menunjukkan hasil terakhir dan latensinya.
- Tombol plus menambah model, pensil mengedit endpoint dan key, minus menghapus provider.
- Untuk provider new-api, badge protokol berganti antara OpenAI, Anthropic, dan Gemini per model.

Memilih model untuk asisten: buka Assistants, edit asisten, lalu atur Default Configuration, Model. Pilih model tetap atau biarkan Remember last used automatically. Model harus aktif di providernya agar muncul.

Jika model gagal, jalankan health check, lalu periksa base URL, key, dan protokolnya. Error kuota di percakapan menawarkan model fallback.

## Memilih provider

Gunakan provider resmi untuk setup paling sederhana dan daftar model native-nya. Gunakan gateway atau **Custom (OpenAI compatible)** saat butuh satu endpoint untuk beberapa model, proxy lokal, atau provider yang tidak ada di daftar preset.

Pilihan platform menentukan field yang muncul. Bedrock meminta metode auth AWS dan region, bukan API key. Provider gateway menampilkan pemilih protokol per model.

## Key, endpoint, dan protokol

- Satu key cukup untuk satu akun. Untuk rotasi, tulis beberapa key di baris terpisah atau pisahkan dengan koma.
- Pertahankan base URL sesuai dokumentasi provider. Tombol reset mengembalikan URL preset.
- Jika gateway melayani beberapa protokol, atur protokol per model; protokol yang salah biasanya muncul sebagai 404 atau bentuk respons yang tidak terduga.
- Mode full URL untuk endpoint yang sudah menyertakan path permintaan. Biarkan mati saat aplikasi harus menambahkan path.

## Health check dan fallback

Jalankan health check setelah mengubah key atau endpoint. Titik menunjukkan hasil terakhir dan latensi; kegagalan menyertakan pesan error di tooltip. Jika percakapan kena error kuota, aplikasi menawarkan model fallback agar pekerjaan bisa lanjut.

## Catatan keamanan

Kredensial provider disimpan di konfigurasi provider aplikasi pada perangkat ini. Perlakukan seperti kredensial lokal lainnya. Hapus provider yang tidak dipakai lagi, dan rotasi key jika mungkin pernah terekspos.

## Checklist

1. Provider dan endpoint tersimpan.
2. Minimal satu model aktif.
3. Health check berhasil.
4. Model muncul di picker model default asisten.
5. Percakapan uji singkat memberi jawaban.

## Bandingkan jenis provider

| Jenis                      | Cocok untuk                                    | Perhatikan                                          |
| -------------------------- | ---------------------------------------------- | --------------------------------------------------- |
| Provider resmi             | Setup paling sederhana dan daftar model native | Sebagian platform meminta kredensial selain API key |
| Gateway / New API          | Satu endpoint untuk beberapa model             | Protokol bisa salah per model                       |
| Custom (OpenAI compatible) | Proxy lokal atau provider yang tidak terdaftar | Anda harus mengisi base URL dan model ID            |
| AWS Bedrock                | Model yang dikelola AWS                        | Metode auth dan region menggantikan API key         |

## Contoh: setup gateway kecil

Anda punya satu URL gateway dan tiga model: model chat cepat, model reasoning, dan model vision. Tambahkan gateway sebagai **Custom (OpenAI compatible)**, isi base URL dan key, tambahkan tiga model ID, lalu atur protokol masing-masing. Jalankan health check pada tiap model sebelum menjadikannya default asisten.
