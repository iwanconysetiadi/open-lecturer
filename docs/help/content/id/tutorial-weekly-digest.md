---
id: tutorial-weekly-digest
order: 37
category: tutorials
route: /scheduled
title: Menyiapkan digest literatur mingguan
summary: Buat tugas terjadwal yang merangkum paper baru, menyimpan riwayat, dan bisa menjadi skill yang dipakai ulang.
---

## Yang Anda butuhkan

- Folder atau proyek berisi paper atau catatan yang dipantau.
- Asisten yang bisa membaca berkas dan menulis ringkasan.
- Cakupan jelas: satu topik, satu folder, satu berkas output.

## Langkah

1. Buka **Scheduled Tasks** (berlabel **Automation** di sidebar) dan pilih **New task**.
2. Beri nama, misalnya "Digest bacaan mingguan".
3. Tulis prompt: folder mana yang dibaca, pertanyaan apa yang dijawab, format ringkasan, dan panjang maksimum.
4. Pilih asisten dan, opsional, proyeknya.
5. Atur frekuensi weekly dan pilih hari serta jam. Tulis deskripsi jadwal dalam bahasa yang jelas.
6. Pilih **New conversation** jika setiap digest berdiri sendiri, atau **Ongoing conversation** jika ingin satu thread yang terus tumbuh.
7. Aktifkan **Queue protection** agar run yang lambat tidak tumpang tindih dengan run berikutnya.
8. Aktifkan **Keep awake** jika komputer mungkin tidur pada waktu terjadwal.
9. Gunakan **Run now** untuk menguji prompt. Baca hasilnya dan perketat instruksi.
10. Saat prompt stabil, gunakan **Turn this task into a skill** agar tugas berikutnya bisa memakainya ulang.

## Yang diharapkan

- Tugas hanya berjalan saat komputer terjaga.
- Run pertama sering perlu penyesuaian prompt; periksa riwayat dan error terakhir.
- Digest adalah ringkasan berkas yang Anda berikan, bukan pencarian literatur kecuali prompt memintanya.

## Checklist

- Cakupan menyebut folder dan topik.
- Format dan panjang output eksplisit.
- Asisten bisa mengakses proyek.
- Queue protection aktif.
- Run uji menghasilkan digest yang bisa dipakai.
- Tugas muncul di riwayat dengan jadwal yang diharapkan.

## Jika ada masalah

- **Tidak ada run**: pastikan komputer terjaga dan tugas aktif.
- **Digest kosong**: pastikan folder berisi berkas yang bisa dibaca dan asisten bisa membukanya.
- **Run tumpang tindih**: aktifkan queue protection dan kurangi cakupan.
- **Output buruk**: buat prompt lebih spesifik dan jalankan lagi sebelum jadwal berikutnya.
