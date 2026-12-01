# Product Requirements Document (PRD): Journal Manuscript Tracker

**Versi:** 0.1 (Draft Awal)  
**Tanggal:** 2026-11-30  
**Status:** Draft untuk Review Stakeholder  
**Referensi Rencana Teknis:** `docs/superpowers/plans/2026-11-30-journal-manuscript-tracker.md`

---

## Daftar Isi

1. [Executive Summary](#1-executive-summary)
2. [Problem Statement](#2-problem-statement)
3. [Target Users & Personas](#3-target-users--personas)
4. [Strategic Context](#4-strategic-context)
5. [Solution Overview](#5-solution-overview)
6. [Success Metrics](#6-success-metrics)
7. [User Stories & Requirements](#7-user-stories--requirements)
8. [Out of Scope](#8-out-of-scope)
9. [Dependencies & Risks](#9-dependencies--risks)
10. [Open Questions](#10-open-questions)
11. [Self-Assessment](#11-self-assessment)

---

## 1. Executive Summary

Kami membangun **Journal Manuscript Tracker**, sebuah aplikasi web berbasis **GitHub Pages** dan **Google Spreadsheet** untuk membantu pengelola/editor jurnal melacak arus masuk-keluar naskah ilmiah beserta statusnya (`submission`, `review`, `production`) dan target volume terbitnya secara real-time. Aplikasi ini menggantikan pencatatan manual di Excel yang rawan tertinggal atau tidak sinkron, dengan pendekatan seperti buku kas ("uang masuk dan keluar") yang dilengkapi riwayat mutasi status, peringatan naskah macet (*aging*), serta sistem autentikasi yang dikonfigurasi langsung di kode tanpa memerlukan database user.

---

## 2. Problem Statement

### Siapa yang mengalami masalah ini?
Pengelola / Editor Jurnal Ilmiah yang bertanggung jawab atas penerimaan, peninjauan, dan penerbitan naskah artikel.

### Apa masalahnya?
Saat ini, pencatatan naskah yang masuk, perubahan status, hingga penentuan edisi/volume terbit masih dilakukan secara manual di file Excel.

### Mengapa ini menyakitkan?
- **Sulit memantau arus naskah secara menyeluruh:** Editor tidak bisa langsung melihat berapa naskah yang masuk bulan ini, berapa yang sedang tertahan di `submission`, `review`, atau `production`, dan berapa yang sudah keluar (`published`/`rejected`).
- **Risiko naskah macet / lupa di-follow-up:** Tanpa indikator umur status (*aging*), naskah yang terlalu lama di tahap `review` atau `submission` mudah terlewat.
- **Tidak ada jejak mutasi status:** Mengubah sel status di Excel menimpa nilai lama sehingga riwayat kapan naskah berpindah tahap hilang.
- **Akses & keamanan kurang praktis:** File Excel lokal sulit diakses lintas perangkat, sementara Google Sheet mentah tanpa antarmuka khusus rawan salah edit rumus/kolom.

🔶 **Assumption:** Volume naskah masuk per bulan berkisar 10–100 naskah sehingga Google Spreadsheet + Google Apps Script masih sangat mencukupi dari sisi kuota dan performa.

---

## 3. Target Users & Personas

### Primary Persona: Pengelola / Chief Editor Jurnal
- **Peran:** Mengelola alur naskah dari masuk hingga terbit di volume/edisi tertentu.
- **Kebutuhan Utama:**
  - Melihat ringkasan arus naskah masuk, aktif per status, dan keluar dalam satu layar.
  - Memindahkan status naskah (`submission` → `review` → `production` → `published`/`rejected`) dengan cepat.
  - Menetapkan dan memfilter naskah berdasarkan target **Volume / Edisi Terbit**.
  - Mengunduh laporan untuk rapat redaksi atau keperluan akreditasi.
- **Hambatan Teknis:** Tidak ingin mengurus server berbayar atau setup database user yang rumit; membutuhkan solusi ringan berbasis GitHub dan Google Spreadsheet.

### Secondary Persona: Asisten Editor / Staf Redaksi
- **Peran:** Membantu input naskah baru dan memperbarui catatan/tautan Google Drive naskah.
- **Kebutuhan Utama:** Antarmuka yang jelas (Kanban & Tabel) agar tidak salah mengubah data seperti saat mengedit spreadsheet mentah.

🔵 **Open Question:** Apakah asisten editor dan chief editor menggunakan satu akun bersama, atau memerlukan beberapa akun dengan peran berbeda (`admin` vs `editor`) di konfigurasi kode?

---

## 4. Strategic Context

- **Tujuan Produk:** Menertibkan operasional redaksi jurnal dengan biaya infrastruktur **Rp 0** (GitHub Pages + Google Apps Script + Google Sheets).
- **Mengapa Sekarang:** Pencatatan manual di Excel semakin menghambat pelacakan status naskah dan perencanaan isi tiap volume/edisi terbit.
- **Diferensiasi Pendekatan:** Mengadopsi mental model **pelacakan kas masuk & keluar** (*cash-flow ledger*) yang familiar, dipadukan dengan Kanban pipeline 3 status utama dan pencatatan mutasi otomatis.

---

## 5. Solution Overview

### Konsep Utama: "Cash-Flow Ledger" untuk Naskah Jurnal
1. **Arus Masuk (`Masuk`):** Setiap naskah baru yang diterima dicatat sebagai transaksi masuk dan otomatis berstatus `submission`.
2. **Pipeline Aktif (3 Status Inti):**
   - `submission` — Naskah baru masuk / pemeriksaan awal (*desk evaluation*).
   - `review` — Naskah sedang dalam proses *peer review* / revisi penulis.
   - `production` — Naskah diterima (*accepted*) dan masuk tahap *copyediting/layout*.
3. **Arus Keluar (`Keluar`):** Naskah yang selesai dari pipeline aktif dicatat sebagai `published` (terbit) atau `rejected` (ditolak/ditarik).
4. **Target Volume Terbit (`targetVolume`):** Setiap naskah memiliki atribut opsional `targetVolume` (misal: `Vol. 5 No. 2 (2026)`) yang dapat diisi sejak awal atau saat masuk tahap `production`/`published`, serta dapat difilter di papan kerja.
5. **Buku Mutasi (`Logs`):** Setiap perubahan status otomatis menambah baris log (`logId`, `manuscriptId`, `fromStatus`, `toStatus`, `actor`, `notes`, `timestamp`) di sheet `Logs`.

### Arsitektur Teknis & Keamanan (Tanpa Database User)
- **Frontend:** SPA statis (React + TypeScript + Vite + Tailwind CSS) di-deploy ke **GitHub Pages**.
- **Backend API:** **Google Apps Script (`Code.gs`)** yang terhubung ke Google Spreadsheet (`Manuscripts` & `Logs`).
- **Autentikasi Tanpa DB User:**
  - Daftar akun (`username`, `salt`, `passwordHash` SHA-256, `role`) dikonfigurasi langsung di `Code.gs` / `ScriptProperties` (sisi server Apps Script, tidak terekspos di bundle frontend).
  - Login menghasilkan *session token* acak yang disimpan di `CacheService` (kedaluwarsa otomatis, misal 6 jam) dan wajib dikirim pada setiap request baca/tulis data.

### Fitur Utama
- **Login Gate:** Layar masuk sebelum data jurnal dapat diakses.
- **Dashboard Ringkasan Kas Naskah:** 5 kartu KPI (`Masuk Bulan Ini`, `Submission`, `Review`, `Production`, `Keluar / Terbit`).
- **Kanban & Table View (Toggle):** Lihat dan pindahkan status naskah secara visual (3 kolom aktif) atau dalam mode tabel untuk pencarian cepat.
- **Filter Volume & Pencarian:** Cari berdasarkan judul/penulis/ID dan filter berdasarkan `targetVolume` atau status.
- **Indikator Aging / SLA:** Penanda otomatis jika naskah terlalu lama di satu status (misal `> 14 hari`).
- **Detail Drawer & Riwayat Mutasi:** Menampilkan detail lengkap naskah, editor `targetVolume`, link Google Drive/OJS, dan timeline perubahan status.
- **Export CSV:** Unduh data naskah (termasuk `targetVolume` dan status terkini) untuk arsip/rapat.

---

## 6. Success Metrics

| Kategori | Metrik | Kondisi Saat Ini | Target |
|---|---|---|---|
| **Primary Metric** | Persentase naskah aktif yang terlacak status & volumenya di web app | 0% (manual di Excel) | **100%** naskah aktif tercatat di sistem |
| **Secondary Metric** | Waktu rata-rata menemukan status/volume suatu naskah | 🔶 Assumption: 2–5 menit cari di Excel | **< 10 detik** via pencarian/filter |
| **Secondary Metric** | Keterlambatan tindak lanjut naskah macet (`> 14 hari` tanpa update) | Tidak terpantau | **Terdeteksi otomatis** lewat badge aging |
| **Guardrail Metric** | Kebocoran data spreadsheet tanpa login | Risiko salah share link | **0** akses API berhasil tanpa token valid |

---

## 7. User Stories & Requirements

### Epic Hypothesis
Kami percaya bahwa dengan menyediakan web app pelacakan naskah bergaya kas masuk-keluar yang terhubung ke Google Spreadsheet dan dilindungi autentikasi kode, pengelola jurnal akan melacak 100% status naskah (`submission`, `review`, `production`) dan alokasi volume terbitnya tanpa kehilangan riwayat perubahan maupun kerumitan mengelola database server.

### User Stories & Acceptance Criteria

#### Story 1: Autentikasi Tanpa Database User
*Sebagai pengelola jurnal, saya ingin login menggunakan username dan password yang dikonfigurasi di kode backend, agar hanya tim redaksi yang dapat melihat dan mengubah data naskah.*
- [ ] Pengguna yang belum login hanya melihat layar login dan tidak menerima data spreadsheet apa pun.
- [ ] Kredensial diverifikasi di `Code.gs` menggunakan hash SHA-256 + salt (bukan plaintext di frontend).
- [ ] Request ke `Code.gs` tanpa token atau dengan token kedaluwarsa mengembalikan error `UNAUTHORIZED`.

#### Story 2: Melihat Ringkasan Arus Masuk, Pipeline, dan Keluar
*Sebagai editor, saya ingin melihat ringkasan jumlah naskah masuk, naskah aktif di tiap status (`submission`, `review`, `production`), dan naskah keluar, agar kondisi redaksi langsung terlihat seperti laporan kas.*
- [ ] Dashboard menampilkan 5 kartu KPI: `Masuk Bulan Ini`, `Submission`, `Review`, `Production`, dan `Keluar (Published/Rejected)`.
- [ ] Angka KPI otomatis diperbarui setelah naskah baru ditambahkan atau statusnya diubah.

#### Story 3: Mencatat Naskah Masuk & Mengubah Status
*Sebagai editor, saya ingin menambahkan naskah baru dan memindahkan statusnya antar tahap, agar posisi setiap artikel selalu akurat.*
- [ ] Form tambah naskah mewajibkan `title` dan `author`, serta menyediakan field opsional `email`, `targetVolume`, `driveUrl`, dan `notes`.
- [ ] Naskah baru otomatis mendapat ID unik (`MS-YYYYMMDD-XXXX`) dan status awal `submission`.
- [ ] Setiap perubahan status memvalidasi nilai status (`submission | review | production | published | rejected`), memperbarui `updatedAt`, dan menulis 1 baris baru di sheet `Logs`.

#### Story 4: Menetapkan & Memfilter Target Volume Terbit
*Sebagai editor, saya ingin menentukan di volume/edisi mana sebuah artikel akan diterbitkan dan memfilter daftar berdasarkan volume tersebut, agar penyusunan daftar isi tiap edisi mudah dilakukan.*
- [ ] Field `targetVolume` (contoh: `Vol. 5 No. 2 (2026)`) dapat diisi saat input awal atau diubah kapan saja melalui Detail Drawer maupun saat transisi status ke `production`/`published`.
- [ ] Kartu/baris naskah menampilkan badge `targetVolume` jika sudah diisi.
- [ ] Board/Tabel menyediakan dropdown filter berdasarkan daftar `targetVolume` yang tersedia.

#### Story 5: Memantau Naskah Macet (*Aging*) & Riwayat Mutasi
*Sebagai editor, saya ingin melihat berapa hari naskah berada di status saat ini serta melihat riwayat perpindahan statusnya, agar tidak ada naskah yang terbengkalai.*
- [ ] Sistem menghitung selisih hari dari `updatedAt` terhadap tanggal saat ini secara aman (jika tanggal tidak valid, tidak menampilkan `NaN`).
- [ ] Naskah aktif yang melebihi ambang batas (misal `> 14 hari`) menampilkan badge peringatan visual.
- [ ] Mengklik naskah membuka Detail Drawer berisi seluruh log mutasi status secara kronologis.

#### Story 6: Export Laporan CSV
*Sebagai editor, saya ingin mengunduh daftar naskah dalam format CSV, agar dapat digunakan untuk laporan redaksi atau akreditasi.*
- [ ] Tombol Export mengunduh file `.csv` berisi kolom `id`, `title`, `author`, `status`, `targetVolume`, `submittedAt`, `updatedAt`, dan `driveUrl`.

### Non-Functional & Technical Constraints
- Komunikasi frontend ke Google Apps Script `doPost` wajib menggunakan `Content-Type: text/plain;charset=utf-8` dengan body JSON string agar tidak terblokir CORS preflight browser.
- Frontend harus dapat di-build sebagai aset statis untuk GitHub Pages (`base` path relatif/terkonfigurasi).

---

## 8. Out of Scope

Fitur berikut **tidak** termasuk dalam rilis versi 1.0 ini:
- **Upload file PDF/DOCX langsung ke aplikasi:** File naskah tetap disimpan di Google Drive/OJS; aplikasi hanya menyimpan tautan (`driveUrl`).
- **Portal login khusus Penulis (*Author*) atau *Reviewer* eksternal:** Aplikasi ini khusus untuk internal pengelola/editor jurnal.
- **Notifikasi email otomatis ke penulis saat status berubah:** Dapat dipertimbangkan pada fase lanjutan menggunakan `MailApp` di Apps Script.
- **Integrasi langsung API OJS (Open Journal Systems):** Data diinput/dikelola mandiri di Google Spreadsheet.

---

## 9. Dependencies & Risks

### Dependencies
- Akun GitHub dengan fitur **GitHub Pages** dan **GitHub Actions** aktif.
- Akun Google dengan akses **Google Spreadsheet** dan **Google Apps Script**.

### Risks & Mitigations
- **Risiko: CORS / Redirect Google Apps Script `doPost` gagal di browser.**  
  *Mitigasi:* Gunakan `Content-Type: text/plain;charset=utf-8` saat `fetch` dari frontend dan deploy Web App GAS dengan akses `Anyone` (keamanan tetap dijaga oleh verifikasi token di dalam `Code.gs`).
- **Risiko: Token sesi habis saat editor sedang mengisi form.**  
  *Mitigasi:* Tangani respons `UNAUTHORIZED` dengan mengarahkan kembali ke layar login secara jelas tanpa crash.
- **Risiko: Penulisan bersamaan membuat ID duplikat.**  
  *Mitigasi:* Gunakan `LockService.getScriptLock()` di `Code.gs` saat operasi tulis (`create` dan `updateStatus`).

---

## 10. Open Questions

1. 🔵 **Open Question:** Apakah pengelola jurnal membutuhkan lebih dari satu akun login (misalnya 1 akun Chief Editor + 1–2 akun Asisten Editor) di konfigurasi `Code.gs`, atau cukup 1 akun bersama?
2. 🔵 **Open Question:** Berapa ambang batas hari (*aging threshold*) yang dianggap "macet" untuk masing-masing status (`submission`, `review`, `production`)? Default awal: `14 hari`.
3. 🔵 **Open Question:** Apakah format penamaan `targetVolume` dibebaskan sebagai teks (misal `Vol. 5 No. 2 (2026)`) atau perlu daftar pilihan tetap (*dropdown master*)?

---

## 11. Self-Assessment

- **Bagian Terkuat:** *Solution Overview* dan *User Stories & Requirements* — alur kas masuk-keluar naskah, 3 status inti, target volume terbit, serta mekanisme auth tanpa database sudah terdefinisi jelas dan selaras dengan rencana teknis.
- **Bagian Terlemah:** *Target Users & Personas* dan *Success Metrics* — angka baseline (jumlah naskah/bulan dan waktu pencarian di Excel) masih berupa asumsi karena belum ada pengukuran langsung.
- **Asumsi Utama yang Perlu Divalidasi:** Jumlah pengguna redaksi yang akan login dan ambang batas hari peringatan naskah macet.
- **Langkah Berikutnya yang Direkomendasikan:** Konfirmasi 3 *Open Questions* di atas (atau gunakan nilai default-nya), lalu lanjutkan ke tahap implementasi berdasarkan [2026-11-30-journal-manuscript-tracker.md](file:///d:/Vibe%20Coder/WebJupiter/docs/superpowers/plans/2026-11-30-journal-manuscript-tracker.md).
