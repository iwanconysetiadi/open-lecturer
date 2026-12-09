---
id: scientific-data
order: 18
category: studios
route: /visualization
title: Scientific Data Studio
summary: Impor data, jelajahi variabel, jalankan statistik dan fit, buat figure, lalu terbitkan report.
keywords:
  - csv
  - data
  - chart
  - figure
  - plot
  - statistics
  - fit
  - signal
  - notebook
  - kaggle
  - dataset
---

Scientific Data Studio menangani dataset dan figure. Studio diatur dalam tab, dan setiap tab membaca dataset aktif yang sama.

- Impor berkas CSV, muat sampel, atau tambahkan dataset dari Kaggle.
- **Data** menampilkan tabel, kolom, tipe, dan pratinjau.
- **Explore** merangkum tiap variabel dan kelengkapannya.
- **Statistics** menghitung statistik deskriptif dan perbandingan grup; **Fit** menambahkan fit; **Signal** menangani smoothing, filter, dan spektrum.
- **Figure** mengatur bentuk chart, sumbu, overlay fit, dan ekspor.
- **Notebook** dan **Report** mengubah pekerjaan menjadi notebook yang reproducible atau laporan tertulis.
- Compute mengekspor analisis atau notebook Python dan menyerahkannya ke Jupyter, Google Colab, atau Kaggle; Import results mengembalikan output beserta provenance.
- Studio menyimpan status per proyek dan bisa mengirim analisis saat ini ke asisten.

## Mengimpor data

Impor CSV, muat dataset sampel, atau gunakan **Add Data** untuk mencari di Kaggle. Tab Data menampilkan kolom, tipenya, dan pratinjau. Periksa delimiter, pemisah desimal, dan baris header sebelum analisis; delimiter yang salah menghasilkan tabel dengan satu kolom.

## Explore dan statistics

**Explore** memberi gambaran cepat tiap variabel dan kelengkapannya. **Statistics** menghitung statistik deskriptif hanya dari sel numerik; sel yang hilang dan non-numerik dikecualikan. Gunakan untuk memeriksa rentang dan perbandingan grup sebelum membuat figure.

## Fit dan signal

**Fit** menambahkan fit ke deret yang dipilih; gunakan hanya jika hubungannya masuk akal, dan simpan persamaan, ukuran sampel, serta rentangnya bersama figure. **Signal** mencakup smoothing, segmentasi, filter, dan spektrum. Kedua tab mencatat transformasinya agar report bisa menjelaskannya.

## Figure

**Figure** adalah ruang kerja chart. Pilih bentuk chart, lalu variabel X dan satu atau beberapa deret Y. Sel yang hilang ditampilkan di pratinjau, dan nilai sumber tidak diubah. Ekspor figure sebagai SVG saat butuh berkas siap publikasi.

## Notebook dan report

**Notebook** mengubah analisis saat ini menjadi notebook yang reproducible. **Report** menyusun dataset, statistik deskriptif, fit, figure, dan detail reproduksibilitas menjadi laporan Markdown yang bisa disalin. Tinjau teks dan kode yang dihasilkan sebelum dibagikan; notebook adalah catatan analisis, bukan pengganti pemeriksaan.

## Handoff compute

**Compute** mengekspor analisis atau notebook Python dan menyerahkannya ke Jupyter, Google Colab, atau Kaggle. Handoff mengunduh berkas berisi baris data dan analisis Anda, membuka runtime, serta menjelaskan langkah upload dan run. **Import results** membawa bundle output kembali ke proyek beserta provenance, berguna saat beberapa run menghasilkan figure yang mirip.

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

Impor CSV, pastikan konsentrasi dan sinyal numerik, lalu plot sinyal terhadap konsentrasi. Tambahkan linear fit hanya jika scatter mendukungnya. Catat persamaan fit, ukuran sampel, dan rentangnya di report, lalu ekspor figure sebagai SVG.
