---
id: teams
order: 20
category: collaboration
route: /team
title: Tim
summary: Biarkan beberapa asisten berkolaborasi di bawah satu leader.
---

Tim menempatkan beberapa asisten pada satu tujuan. Buat tim dari Teams, lalu pilih nama, team leader, anggota tim, dan folder workspace.

- Leader memahami tujuan dan mengoordinasikan anggota.
- Asisten yang sama bisa dipilih lebih dari sekali.
- View beralih antara tata letak parallel, single, dan board.
- Activity feed memfilter berdasarkan anggota, pesan, tugas, dan pesan sistem.
- Add member menambah asisten lain; Anda juga bisa meminta leader mengaturnya.
- Rename tim dari menu header-nya.
- Aksi anggota menghubungkan ulang asisten atau memulai konteks baru sambil mempertahankan riwayat chat dan tugas.
- Archive mengeluarkan tim dari daftar aktif tanpa menghapus riwayatnya.

Jika anggota gagal start, ganti modelnya atau hapus dari member bar, lalu coba lagi. Pekerjaan tim juga bisa berjalan terjadwal, tetapi tugas terjadwal tim harus tetap di percakapan tim.

## Membuat tim

Buka **Teams**, pilih **New Team**, lalu atur nama tim, team leader, anggota tim, dan folder workspace. Leader memahami tujuan dan mengoordinasikan anggota. Asisten yang sama bisa dipilih lebih dari sekali, berguna saat satu spesialis menangani beberapa tugas paralel. Rename tim nanti dari menu header-nya; pengarsipan tetap menyimpan riwayatnya.

## Leader dan anggota

Leader menerima brief dan mengubahnya menjadi tugas. Anggota mengerjakan tugas yang diberikan dan melapor kembali. Anggota bisa ditambahkan setelah pembuatan; Anda juga bisa meminta leader menyiapkan spesialis tambahan saat ada celah.

## View

Gunakan **View** untuk beralih antara tata letak parallel, single, dan board. Parallel menampilkan anggota bekerja berdampingan; single fokus pada satu anggota; board mengelompokkan pekerjaan berdasarkan tugas atau status. Pilihan ini untuk pemantauan, bukan mengubah jalannya pekerjaan.

## Activity

Activity feed menampilkan pesan, tugas, pemberitahuan sistem, dan output terminal. Filter berdasarkan anggota, jenis pesan, atau tugas. Gunakan untuk menemukan momen tepat sebuah tugas gagal tanpa menggulir seluruh chat.

## Aksi anggota

Buka menu aksi anggota untuk menghubungkan ulang atau memulai konteks baru. Memulai konteks baru mempertahankan riwayat chat dan tugas, tetapi membuat sesi backend baru. Anggota yang gagal start bisa dicoba lagi setelah mengganti model atau menghapusnya.

## Tugas terjadwal tim

Tim bisa berjalan terjadwal, tetapi tugasnya harus tetap di percakapan tim pemiliknya. Ini menjaga konteks tim dan mencegah run terjadwal membuat percakapan terpisah.

## Pemecahan masalah

- Leader gagal start: periksa model dan runtime agent-nya.
- Satu anggota gagal: ganti modelnya atau hapus, lalu coba lagi.
- Tim terlihat idle: buka sesi dan cek activity feed untuk pertanyaan yang menunggu.
- Konteks salah: mulai konteks baru untuk anggota yang macet.

## Tampilan tim

| Tampilan | Cocok untuk                                    | Yang terlihat                   |
| -------- | ---------------------------------------------- | ------------------------------- |
| Parallel | Memantau beberapa anggota sekaligus            | Pekerjaan anggota berdampingan  |
| Single   | Mengikuti satu anggota dengan dekat            | Output dan riwayat satu anggota |
| Board    | Mengelompokkan pekerjaan per tugas atau status | Kartu berdasarkan status tugas  |

## Contoh: tim review

Buat tim dengan leader, reviewer metode, dan reviewer tulisan. Gunakan Parallel saat mereka membaca manuskrip, beralih ke Single saat satu temuan perlu diselidiki, dan gunakan Board untuk melihat temuan yang masih terbuka. Leader menjaga tujuan bersama dan mengumpulkan daftar akhir.
