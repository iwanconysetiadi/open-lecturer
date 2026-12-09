---
id: scheduled
order: 22
category: collaboration
route: /scheduled
title: Tugas terjadwal
summary: Jalankan prompt sesuai jadwal, dengan queue protection dan riwayat run.
keywords:
  - scheduled
  - cron
  - timer
  - automation
  - task
  - jadwal
  - tugas
---

Scheduled Tasks menjalankan prompt asisten sesuai jadwal. Di sidebar entrinya berlabel **Automation**; halamannya sendiri berjudul **Scheduled Tasks**.

- Buat tugas dari halaman ini atau minta pembuatannya di percakapan mana pun.
- Atur nama, prompt, asisten, frekuensi (manual, hourly, daily, weekdays, weekly, atau cron kustom), dan deskripsi jadwal.
- Pilih percakapan baru untuk setiap run, atau terus membangun di satu percakapan. Execution mode tidak bisa diubah setelah dibuat.
- Opsional: atur proyek untuk pekerjaan berkas dan model untuk run.
- Queue protection melewati trigger baru saat run sebelumnya masih berjalan.
- Keep awake mencegah komputer tidur agar tugas bisa berjalan. Tugas hanya berjalan saat komputer terjaga.
- Run now memicu tugas segera. Halaman detail menampilkan riwayat, instruksi, dan error.
- Pause, resume, atau delete tugas; menghapus juga menghapus percakapannya.
- Turn this task into a skill menyimpan prompt sebagai skill yang bisa dipakai ulang.

## Membuat tugas

Buka **Scheduled Tasks**, lalu pilih **New task**. Anda bisa membuatnya manual atau meminta pembuatannya di percakapan mana pun. Formulir meminta nama, prompt, asisten, frekuensi, dan deskripsi jadwal.

## Frekuensi dan cron

Preset mencakup manual, hourly, daily, weekdays, dan weekly. Mode custom menampilkan interval atau ekspresi cron. Deskripsi jadwal ditampilkan di daftar tugas, jadi tulis dengan bahasa yang jelas. Tugas cron custom tidak bisa diedit lewat picker preset; mengganti frekuensi akan menggantikan jadwal custom.

## Execution mode

Pilih **New conversation** untuk run independen, atau **Ongoing conversation** untuk terus membangun di satu thread. Execution mode tidak bisa diubah setelah dibuat. Tugas tim harus tetap di percakapan tim pemiliknya, sehingga mode-nya terkunci.

## Proyek, model, dan antrean

Atur proyek saat tugas membutuhkan berkas. Pilih model saat tugas tidak boleh memakai default asisten. **Queue protection** melewati trigger baru saat run sebelumnya masih berjalan, mencegah pekerjaan tumpang tindih.

## Menjaga komputer tetap terjaga

Tugas terjadwal hanya berjalan saat komputer terjaga. **Keep awake** mencegah tidur selama tugas aktif. Jika tugas tidak berjalan, periksa status, error terakhir, dan apakah komputer sempat tidur.

## Riwayat dan aksi

Halaman detail menampilkan instruksi, jadwal, riwayat, dan error. Gunakan **Run now** untuk menguji segera. Pause, resume, atau delete tugas; menghapus juga menghapus percakapannya. **Turn this task into a skill** menyimpan prompt sebagai skill yang bisa dipakai ulang.

## Pilihan frekuensi

| Frekuensi   | Pakai saat                          | Catatan                                            |
| ----------- | ----------------------------------- | -------------------------------------------------- |
| Manual      | Ingin menyimpan prompt, bukan timer | Jalankan dari halaman detail                       |
| Hourly      | Pemeriksaan berulang yang singkat   | Bisa tumpang tindih jika run lambat                |
| Daily       | Digest pagi atau akhir hari         | Atur jam dan jaga komputer tetap terjaga           |
| Weekdays    | Rutinitas hari kerja                | Melewati akhir pekan                               |
| Weekly      | Digest literatur atau status        | Pilih hari dan jam                                 |
| Custom cron | Jadwal yang presisi                 | Mengganti preset akan menggantikan ekspresi custom |

## Contoh: dua jadwal

Gunakan tugas harian untuk ringkasan inbox singkat dan tugas mingguan untuk digest literatur. Aktifkan queue protection untuk keduanya. Jika run harian lambat, tugas mingguan tidak terpengaruh; jika tugas yang sama masih berjalan, trigger berikutnya dilewati.
