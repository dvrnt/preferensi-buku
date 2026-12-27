# Gaya infografik

- **Tujuan:** pembaca dapat melihat berapa orang yang menyukai fiksi dan membandingkan persentase penulis tanpa mengetuk elemen apa pun. Grafik adalah bagian dari artikel, bukan dasbor.
- **Tipografi:** seperti rujukan `prediksi-live`, Lora tebal untuk judul, PT Sans untuk teks dan label langsung. Warna arang di atas putih tetap sama dalam mode gelap dan cetak. Fon lokal disertai lisensi di `fonts/`.
- **Piktogram:** satu buku untuk satu responden. Buku berisi warna berarti menyukai fiksi, lima buku bergaris luar menandai responden lainnya. Variasi biru dan ornamen tidak menunjukkan subkategori. Ilustrasi buku terbuka di kepala halaman tidak masuk hitungan.
- **Batang:** semua penulis memakai warna dan garis awal yang sama. Panjang menunjukkan nilai relatif terhadap angka tertinggi, bukan komposisi seluruh responden. Sorotan saat kursor lewat hanya memudahkan pembacaan baris.
- **Tata letak:** kolom sempit menumpuk grafik, kolom sedang menyandingkan angka dengan ilustrasi, dan layar lebar menyandingkan kedua grafik. Target minimum 320 piksel, dengan pemeriksaan tambahan pada 280 piksel untuk kolom di dalam artikel.
- **Berkas:** `tokens.css` menetapkan fon, warna, ukuran, dan jarak. `kit.css` mengatur tata letak serta bentuk penanda. SVG di `art/` menyimpan warna ilustrasi sendiri agar bisa dipakai terpisah. Ekspor memakai palet yang sama dan koordinat tetap untuk rasio 4:5.
