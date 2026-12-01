# Panduan Setup Backend Google Spreadsheet & Apps Script

## 1. Siapkan Google Spreadsheet
1. Buat Google Spreadsheet baru di Google Drive Anda (misalnya beri nama **Jurnal Ledger DB**).
2. Buka menu **Extensions → Apps Script**.
3. Hapus isi default di `Code.gs`, lalu salin seluruh isi file `gas/Code.gs` ke dalamnya dan simpan (`Ctrl+S`).

## 2. Ganti Password & Akun Editor
1. Di bagian atas `Code.gs`, ubah objek `USERS` sesuai username dan password yang Anda inginkan.
2. Untuk membuat password baru yang lebih aman, ubah `salt` dan `password` pada fungsi `printPasswordHash()`, jalankan fungsi tersebut di Apps Script Editor, lihat **Execution log**, lalu salin hasilnya.
3. Jalankan fungsi `setupSheets()` satu kali untuk membuat tab `Manuscripts` dan `Logs` beserta header kolomnya secara otomatis.

## 3. Deploy sebagai Web App
1. Klik **Deploy → New deployment**.
2. Pilih tipe **Web app**.
3. Isi:
   - **Execute as:** `Me` (akun Google pemilik spreadsheet)
   - **Who has access:** `Anyone` *(keamanan tetap terjaga karena semua data hanya bisa diakses setelah login dan mengirim session token yang valid)*
4. Klik **Deploy**, berikan izin akses saat diminta, lalu salin **Web app URL** (`https://script.google.com/macros/s/.../exec`).

## 4. Hubungkan ke Front-End & GitHub Pages
- **Untuk uji coba lokal:** buat file `.env.local` di root proyek:
  ```env
  VITE_GAS_WEBAPP_URL=https://script.google.com/macros/s/URL_ANDA/exec
  ```
- **Untuk GitHub Pages:** masuk ke repository GitHub → **Settings → Secrets and variables → Actions → Variables** → tambahkan variable bernama `VITE_GAS_WEBAPP_URL` dengan nilai Web App URL tersebut.
