# Buku Favorit Responden Gen Z

Buka `index.html` langsung, atau jalankan `npm start` lalu buka **http://127.0.0.1:4173/** di komputer ini. Server pratinjau hanya menerima koneksi lokal. Grafik, teks, dan fon tersedia tanpa koneksi internet.

## Pasang di artikel

1. Unggah `index.html`, `embed.js`, dan folder `art/`, `design/`, `fonts/` ke satu direktori di server statis. Pertahankan struktur foldernya.
2. Sisipkan skrip berikut di antara dua paragraf artikel. Ganti URL contoh dengan alamat publik berkas `embed.js`, bukan alamat localhost.

```html
<script src="https://example.com/preferensi-buku/embed.js"></script>
```

Grafik mengikuti lebar kolom artikel. Tinggi iframe menyesuaikan otomatis setelah fon dimuat, lebar berubah, atau perangkat diputar. Jika CMS melarang skrip, tersedia dua tata letak statis:

- `exports/buku-favorit-ponsel.png` untuk kolom ponsel, diambil dari tampilan 390 piksel dengan resolusi 3×.
- `exports/buku-favorit.png` atau `exports/buku-favorit.svg` untuk format 4:5 (1080 × 1350). SVG memuat teks yang dapat disunting dan fon tertanam.

Ketuk batang penulis untuk melihat persentasenya. Ketuk kembali, ketuk di luar batang, atau tekan `Esc` untuk menutupnya. Versi cetak dan gambar tetap menampilkan semua angka.

Ketuk **Penyuka fiksi** atau **Responden lainnya** untuk menyorot kelompok yang dipilih. Ketuk sekali lagi atau tekan `Esc` untuk melihat semua responden. Angka dan keterangan tetap terbaca tanpa interaksi.

## Sebelum terbit

- Judul mengikuti naskah. Konfirmasikan usia responden untuk memastikan sebutan Generasi Z. Survei sukarela di Jakarta ini tidak mewakili seluruh populasi.
- Angka 84,38% sesuai dengan 27 dari 32 responden. Delapan nama mengikuti daftar terakhir yang diberikan. Persentase penulis tidak dinormalisasi dan tidak dikonversi ke jumlah orang. Konfirmasikan dasar persentase itu kepada penyusun survei sebelum mengganti catatan di kaki grafik.

## Penyuntingan dan pemeriksaan

Ubah naskah dan tabel di `index.html`. Untuk tiap baris, samakan `--share` dengan nilai yang ditampilkan. Gunakan titik desimal untuk CSS dan koma untuk teks. Jika nilai terbesar berubah, sesuaikan `--maximum` di `design/kit.css`.

Di SVG `#pembaca`, setiap `<use>` langsung di kelompok `.fans` dan `.others` mewakili satu responden. Atribut `transform` mengatur posisi pada `art/ruang-baca.svg` (800 × 520). Variabel `--seat` menempatkan orang yang sama pada `art/ruang-baca-ponsel.svg` (800 × 278). Jika ukuran latar berubah, sesuaikan `--room-ratio` di `design/tokens.css` dan dimensi di `<picture>`. Perbarui acuan uji jika datanya dikoreksi.

Hanya pengujian dan pembuatan ulang ekspor yang memerlukan Playwright:

```sh
npm ci
npx playwright install chromium
npm run export
npm test
```
