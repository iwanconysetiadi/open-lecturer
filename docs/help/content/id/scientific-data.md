---
id: scientific-data
order: 18
category: studios
route: /visualization
title: Scientific Data Studio
summary: Impor data, analisis, buat chart, dan lanjutkan di notebook cloud.
---

Scientific Data Studio menangani dataset dan figure.

- Impor berkas CSV atau jelajahi dataset di Kaggle browser.
- Tampilan data menampilkan kolom dan memungkinkan Anda memilih X dan minimal satu variabel Y.
- Chart Preview menggambar figure; perintah statistics, fits, signal processing, dan figure tersedia di panel perintah.
- Compute mengekspor analisis atau notebook Python dan menyerahkannya ke Jupyter, Google Colab, atau Kaggle. Handoff mengunduh berkas berisi baris data dan analisis Anda, membuka runtime, serta menjelaskan langkah upload dan run.
- Import results mengembalikan bundle output beserta provenance.
- Aksi Notebook dan report mengubah pekerjaan menjadi notebook yang reproducible atau laporan tertulis.
- Studio menyimpan status per proyek, dan prompt assistant review mengirim analisis saat ini ke asisten.

Dataset dan hasil tetap berada di proyek agar analisis bisa direproduksi nanti.

## Mengimpor data

Impor CSV, atau jelajahi dataset di Kaggle browser. Tampilan data menampilkan kolom, tipenya, dan pratinjau. Periksa delimiter, pemisah desimal, dan baris header sebelum analisis; delimiter yang salah menghasilkan tabel dengan satu kolom.

## Variabel dan chart

Pilih variabel X dan minimal satu Y, lalu buka Chart Preview. Panel chart menyediakan statistics, fits, signal processing, dan kontrol figure. Gunakan panel perintah saat butuh operasi tertentu, bukan preset.

## Handoff compute

**Compute** mengekspor analisis atau notebook Python dan menyerahkannya ke Jupyter, Google Colab, atau Kaggle. Handoff mengunduh berkas berisi baris data dan analisis Anda, membuka runtime, serta menjelaskan langkah upload dan run. Gunakan saat studio lokal tidak cukup atau saat notebook dibutuhkan untuk reproduksibilitas.

## Mengimpor hasil

**Import results** membawa bundle output kembali ke proyek beserta provenance. Provenance mencatat asal hasil, berguna saat beberapa run menghasilkan figure yang mirip.

## Notebook dan report

Aksi Notebook dan report mengubah analisis saat ini menjadi notebook yang reproducible atau laporan tertulis. Tinjau teks dan kode yang dihasilkan sebelum dibagikan; notebook adalah catatan analisis, bukan pengganti pemeriksaan.

## Persistensi proyek

Studio menyimpan status per proyek. Membuka proyek lagi memulihkan dataset, variabel, dan pengaturan. Dataset dan hasil tetap di proyek agar analisis bisa direproduksi nanti.

## Pilihan chart

| Pertanyaan             | Chart                   | Catatan                                                   |
| ---------------------- | ----------------------- | --------------------------------------------------------- |
| Membandingkan kategori | Bar                     | Urutkan berdasarkan nilai kecuali urutan kategori penting |
| Menunjukkan tren       | Line                    | Jaga interval sumbu x tetap konsisten                     |
| Menunjukkan hubungan   | Scatter                 | Tambahkan fit hanya jika hubungannya masuk akal           |
| Menunjukkan distribusi | Histogram atau box plot | Sebutkan lebar bin atau pengelompokannya                  |
| Menunjukkan komposisi  | Stacked bar             | Hindari terlalu banyak kategori dalam satu stack          |

## Contoh: dataset kalibrasi

Impor CSV, pastikan konsentrasi dan sinyal numerik, lalu plot sinyal terhadap konsentrasi. Tambahkan linear fit hanya jika scatter mendukungnya. Catat persamaan fit, ukuran sampel, dan rentangnya; ekspor figure dan sertakan detail yang sama di report.
