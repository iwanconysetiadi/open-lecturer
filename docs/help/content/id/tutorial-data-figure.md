---
id: tutorial-data-figure
order: 32
category: tutorials
route: /visualization
title: From CSV to figure and report
summary: Import a dataset, check its columns, build a figure, and turn the analysis into a notebook or report.
---

## Yang Anda butuhkan

- CSV dengan baris header dan pemisah desimal yang konsisten.
- Proyek, jika dataset dan hasil ingin tetap bersama.
- Pertanyaan: perbandingan, tren, distribusi, korelasi, atau fit.

## Langkah

1. Buka **Data** dan impor CSV. Periksa pratinjau: jumlah kolom harus cocok dengan berkas, bukan satu kolom raksasa.
2. Periksa tipe kolom. Kolom numerik yang tersimpan sebagai teks tidak akan terplot benar; perbaiki sumber atau konversi sebelum analisis.
3. Pilih variabel X dan satu atau lebih Y. Mulai dengan satu Y agar figure pertama mudah dibaca.
4. Buka **Chart Preview**. Pilih jenis chart yang cocok dengan pertanyaan: bar untuk kategori, line untuk tren, scatter untuk hubungan, histogram untuk distribusi.
5. Tambahkan statistik atau fit hanya jika mendukung pertanyaan. Catat uji, pengelompokan, dan ukuran sampel yang dipakai.
6. Gunakan **Compute** saat analisis membutuhkan Python, notebook, atau komputasi lebih besar. Handoff mengunduh berkas berisi baris data dan analisis Anda, lalu membuka Jupyter, Colab, atau Kaggle.
7. Jalankan notebook di cloud runtime, unduh bundle output, lalu gunakan **Import results** untuk membawanya kembali beserta provenance.
8. Gunakan **Notebook** untuk merekam analisis reproducible, atau **Report** untuk menyusun ringkasan tertulis.
9. Periksa figure pada ukuran final. Label, unit, dan legenda sering bertabrakan saat figure diekspor lebih kecil.

## Yang diharapkan

- Studio menyimpan status per proyek, jadi membuka proyek lagi memulihkan dataset dan variabel.
- Hasil impor membawa provenance, tetapi tidak otomatis direkonsiliasi dengan dataset lokal.
- Report adalah draf. Verifikasi angka dan klaim statistik sebelum dibagikan.

## Checklist

- Delimiter dan pemisah desimal benar.
- Kolom numerik benar-benar numerik.
- Satu pertanyaan jelas per figure.
- Sumbu punya label dan unit.
- Notebook atau report menyebut dataset dan metode.
- Hasil impor menunjukkan asalnya.

## Jika ada masalah

- **Hanya satu kolom**: ubah delimiter dan impor ulang.
- **Chart kosong**: pastikan variabel Y numerik dan tidak punya nilai hilang yang merusak skala.
- **Cloud runtime gagal**: ekspor ulang berkas dan upload manual; periksa kebutuhan package runtime.
