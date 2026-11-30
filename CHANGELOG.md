# 🔄 Changelog — Stockbit Screener, Movers & BSJP Saver

Semua catatan perubahan dan pembaruan fitur untuk ekstensi browser dan Google Apps Script tercatat di dokumen ini.

---

## 📌 Versi 1.4.0 (Terbaru) — Extension v1.1.0

### ✨ Penggabungan Ekstensi BSJP Screener Movers
* **Integrasi Penuh `BSJP Screener (Top Gainer x Vol x Freq)` ke `Stockbit_Screener_Movers_Saver`:**
  * Fitur screening strategi BSJP (irisan **Top Gainer > 7%**, **Top 20 Volume**, dan **Top 20 Freq**) kini tergabung langsung di dalam satu ekstensi bersama **Screener Saver** dan **Movers Saver** (`manifest.json` v1.1.0).
  * Akses praktis langsung melalui sidebar **Movers** di Stockbit via tombol **`⚡ BSJP`** (bersebelahan dengan tombol Download Movers, Sync Movers, dan Settings), serta dukungan toolbar popup ([popup.html](popup.html) & [popup.js](popup.js)).
  * Tombol melayang (FAB) BSJP Pop-up dihilangkan agar tampilan Stockbit lebih bersih; penggunaan cukup klik sidebar **Movers** lalu klik **`⚡ BSJP`**.

### 🎨 Penyempurnaan Tampilan Pop-up BSJP Screener Movers
* **Notice Waktu Efektif:** Ditambahkan banner peringatan **`⏰ Notice: Efektif di-run jam 15.25 - 15.30 WIB`** pada pop-up BSJP Screener, tips empty state, dan toolbar popup.
* **Teks Rekomendasi Diperbarui:** Label rekomendasi pada info bar diubah menjadi **`💡 Rekomendasi Ambil 3 saham max 5`**.
* **Tampilan Lebih Ringkas & Fokus:**
  * Kartu emiten hasil screening kini hanya menampilkan 2 tombol aksi utama: **`📈 Chartbit`** dan **`📋 Salin`** (tombol Orderbook dan Broksum dihapus).
  * Subtitle *"Compare Top Gainer (>7%) × Top Vol (Top 20) × Top Freq (Top 20)"* pada header pop-up dihapus.
  * Badge *"X Saham Lolos Irisan"* pada info bar dihapus.
  * Catatan footer diringkas menjadi pengingat analisa sebelum entry buy (teks *"Cek ketebalan Bid-Offer HAKA, resisten chart, dan akumulasi Broker Summary."* dihapus).

### 📊 Penambahan Sheet `bsjp_records` di Google Spreadsheet (`google_apps_script.js` v1.4.0)
* **Sinkronisasi Langsung ke Google Sheets:** Ditambahkan tombol **`☁️ Sync BSJP ke Sheets`** pada header pop-up BSJP Screener yang memanfaatkan URL Web App Google Sheets yang sama.
* **Sheet Baru `bsjp_records` (Sebelum `setting_kategori`):**
  * Otomatis dibuat oleh `setupTemplateViews()` maupun `doPost()` (`action: "appendBsjp"` / `type: "bsjp"`).
  * Menyimpan kolom: `No`, `Tanggal`, `Hari`, `Waktu Scan (WIB)`, `Emiten`, `Harga`, `Kenaikan (%)`, `Rank Gainer`, `Rank Vol`, `Volume`, `Rank Freq`, `Freq`, `Value`, `Net Foreign`, dan `Top Value?`.
  * `reorderAllSheets()` diperbarui sehingga urutan tab baku menjadi:
    `panduan_penggunaan` → `calendar_view` → `movers_dashboard` → `screener_dashboard` → `movers_records` → `screener_records` → **`bsjp_records`** → `setting_kategori`.
* **Dokumentasi:** Menambahkan bagian `bsjp_records` pada sheet `panduan_penggunaan` dan memindahkan seluruh catatan rilis dari `README.md` ke file terpisah `CHANGELOG.md`.

---

## 📌 Versi 1.3.9
* **Deteksi Warna Net Foreign Otomatis Lintas Seluruh Kategori Movers (Merah = Jual, Hijau = Beli):**
  * Fitur deteksi cerdas pada ekstensi browser (`content.js`) kini mendeteksi warna teks kolom *Net Foreign* di semua kategori Movers (**Top Loser**, **Top Gainer**, **Top Value**, **Top Volume**, **Top Frequency**):
    * **Warna Merah (Foreign Jualan / Net Foreign Sell):** Otomatis diformat dan ditulis menggunakan tanda kurung **`(value)`**, misalnya **`(100)`** atau **`(15.2 B)`** sebagai representasi angka negatif.
    * **Warna Hijau (Foreign Beli / Net Foreign Buy):** Otomatis ditulis secara normal **`value`** tanpa tanda kurung, misalnya **`100`** atau **`15.2 B`**.
    * **Kategori Baku:** Kategori *Net Foreign Sell* tetap 100% menggunakan format tanda kurung `(...)`, dan *Net Foreign Buy* normal tanpa kurung.
  * Berlaku untuk proses scraping, ekspor file Excel (`.xlsx`), webhook sinkronisasi Google Sheets (`doPost`), serta auto-normalisasi data riwayat negatif di `movers_records`.
* **Fitur 1-Klik Download & Panduan Update `content.js` di Modal Update Script Google Sheets:**
  * Pada dialog toolbar Google Sheets **`🚀 Stockbit Tools` > `🔄 Update Script`**, kini ditambahkan panel **🧩 Update Ekstensi Browser (content.js)**:
    * **Tombol 1-Klik Download `content.js`:** Mengunduh file `content.js` versi terbaru langsung dari GitHub ke folder Downloads browser pengguna secara instan.
    * **Tombol Download Ekstensi Lengkap (.zip):** Opsi alternatif untuk mengunduh keseluruhan bundle ekstensi terbaru.
    * **Panduan 3 Langkah Mudah:** Petunjuk jelas dan praktis bagi pengguna untuk menimpa file `content.js` lama di folder ekstensi lokal dan me-reload ekstensi di `chrome://extensions` atau `edge://extensions`.

---

## 📌 Versi 1.3.8
* **Format Nilai Negatif Parentheses `(...)` pada Kolom Net Foreign untuk Kategori Net Foreign Sell:**
  * Pada kategori **Net Foreign Sell** di fitur Movers, nilai pada kolom *Net Foreign* kini secara baku otomatis dibungkus tanda kurung `(...)` untuk merepresentasikan angka negatif / arus jual asing (contoh: nilai `100` ditulis menjadi **`(100)`**, `15.2 B` ditulis menjadi **`(15.2 B)`**).
  * Berlaku menyeluruh saat scraping di ekstensi browser (`content.js`), ekspor file Excel lokal, penerimaan data webhook Google Apps Script (`doPost`), serta otomatis menormalisasi data riwayat lama di sheet `movers_records` via `formatExistingNetForeignSellParentheses`.
* **Tabel Irisan Ketiga (Movers & Screener) di Bagian Bawah Calendar View:**
  * Menghadirkan tabel irisan terpadu otomatis yang diletakkan persis di bawah kalender 6 minggu pada sheet `calendar_view`:
    * **Bagian 1: 🔥 IRISAN HARI SAMA (SAME-DAY CONFLUENCE):** Menyaring saham yang pada hari bursa yang sama lolos filter kategori Movers (Kiri) SEKALIGUS lolos Screener (Kanan). Dilengkapi dengan nomor urut, kode emiten, total hari kemunculan (dengan indikator stabilo hijau `🟢` untuk ≥ 2 hari), daftar tanggal kemunculan bursa, kategori Movers yang terpenuhi, serta screener dan bintang `⭐`.
    * **Bagian 2: 📅 IRISAN PERIODE BULAN (HARI BERBEDA):** Menyajikan saham-saham yang aktif di Movers dan Screener pada bulan yang sama namun di tanggal bursa yang berbeda untuk melengkapi analisis momentum bulanan.
    * **Ultra-Cepat & Auto-Update:** Menggunakan metode batching `mergeAcross` dan sinkron otomatis terhadap perubahan filter checkbox Movers, dropdown Screener, maupun pilihan Bulan/Tahun.

---

## 📌 Versi 1.3.7
* **Standardisasi & Penguncian Zona Waktu Otomatis ke Asia/Jakarta (WIB / GMT+07:00):**
  * Script Google Apps Script kini secara otomatis mengunci setelan zona waktu spreadsheet ke **Asia/Jakarta (WIB)** (`ensureWIBTimeZone`) saat setup awal, sinkronisasi data (`doPost`), maupun refresh tampilan.
  * Menyelaraskan secara total seluruh alur kerja antara domisili pengguna di WIB, jam perdagangan Bursa Efek Indonesia (09.00 WIB), ekstensi browser, dan spreadsheet Google Sheets.
  * Seluruh fungsi parsing tanggal (`parseDateToYMD`) dan deteksi nama hari Indonesia (`getIndonesianDay`) diproses secara paten dalam zona waktu Asia/Jakarta.

---

## 📌 Versi 1.3.6
* **Penambahan Menu & Alat Bantu: 🛠️ Koreksi Tanggal Records:**
  * Menyediakan jendela interaktif 1-klik di Google Sheets (`🚀 Stockbit Tools` > `🛠️ Koreksi Tanggal Records`) untuk memeriksa dan memperbaiki tanggal data transaksi yang terlanjur salah tercatat di sheet `movers_records` dan `screener_records`:
    * **Tombol Cepat 1-Klik:** Langsung mengubah data tanggal 21 Nov (Sabtu) menjadi 20 Nov (Jumat), atau 20 Nov menjadi 19 Nov (Kamis).
    * **Koreksi Tanggal Kustom:** Memungkinkan pengguna memasukkan tanggal lama dan tanggal baru yang diinginkan untuk mengoreksi baris tanggal mana pun secara massal.
    * **Tabel Ringkasan Otomatis:** Menampilkan daftar tanggal yang saat ini tersimpan beserta jumlah barisnya di kedua sheet records.
    * **Auto-Sync Kolom Hari & Tampilan Kalender:** Kolom "Hari" di `screener_records` otomatis disesuaikan dan tampilan kalender/dashboard langsung ter-update seketika.

---

## 📌 Versi 1.3.5
* **Perbaikan Bug Sinkronisasi Data Bursa (Waktu Buka BEI 09.00 WIB & Akhir Pekan):**
  * **Sinkronisasi Otomatis Pra-Pembukaan Bursa (< 09.00 WIB):** Jam bursa saham Indonesia (IDX) resmi dibuka pukul 09.00 WIB. Sebelum jam 09.00 WIB, bursa hari ini belum berjalan sehingga data yang tampil di Stockbit merupakan data penutupan hari bursa sebelumnya:
    * **Rabu sebelum 09.00 WIB** ➔ Otomatis dicatat sebagai data hari **Selasa (H-1)** dengan kolom Hari tertulis **Selasa**.
    * **Kamis sebelum 09.00 WIB** ➔ Otomatis dicatat sebagai data hari **Rabu (H-1)** dengan kolom Hari tertulis **Rabu**.
    * **Jumat sebelum 09.00 WIB** ➔ Otomatis dicatat sebagai data hari **Kamis (H-1)** dengan kolom Hari tertulis **Kamis**.
    * **Selasa sebelum 09.00 WIB** ➔ Otomatis dicatat sebagai data hari **Senin (H-1)** dengan kolom Hari tertulis **Senin**.
    * **Senin sebelum 09.00 WIB** ➔ Otomatis dicatat sebagai data hari **Jumat minggu lalu (H-3)** dengan kolom Hari tertulis **Jumat**.
    * **Pukul 09.00 WIB ke atas (Senin – Jumat)** ➔ Dicatat sebagai data transaksi bursa hari ini.
  * **Sinkronisasi Akhir Pekan (Sabtu & Minggu):** Bursa libur, seluruh data otomatis dicatat sebagai penutupan hari **Jumat**.
* **Perbaikan Bug Pergeseran Tanggal & Normalisasi Zona Waktu Spreadsheet:**
  * **Pencabutan Paksa Timezone:** Menghapus fungsi `setSpreadsheetTimeZone("Asia/Jakarta")` yang sebelumnya menyebabkan tanggal di lembar riwayat (*movers_records* dan *screener_records*) bergeser.
  * **Pemulihan Parsing Tanggal Semula:** Fungsi `parseDateToYMD` kembali menggunakan setelan default zona waktu Spreadsheet pengguna (`ss.getSpreadsheetTimeZone()`) sehingga format tanggal pada data riwayat yang sudah ada tetap aman dan tidak berubah.
  * **Sinkronisasi Kolom Hari & Tanggal:** Kolom "Hari" pada `screener_records` kini diekstrak langsung dari tanggal transaksi yang dicatat, menjamin hari dan tanggal selalu cocok 100%.

---

## 📌 Versi 1.3.4
* **Penanganan Cerdas Sinkronisasi Akhir Pekan (Sabtu / Minggu ➔ Tanggal Penutupan Jumat):**
  * **Sinkronisasi Otomatis Mengikuti Hari Bursa:** Pada akhir pekan (Sabtu & Minggu), bursa efek Indonesia (IDX) libur dan data yang tampil di Stockbit merupakan data penutupan perdagangan hari Jumat. Ekstensi browser dan Google Apps Script kini otomatis mendeteksi:
    * Jika sync/ekspor dilakukan di hari **Sabtu**, tanggal otomatis ditetapkan ke hari **Jumat (H-1)** dan kolom Hari tertulis **Jumat**.
    * Jika sync/ekspor dilakukan di hari **Minggu**, tanggal otomatis ditetapkan ke hari **Jumat (H-2)** dan kolom Hari tertulis **Jumat**.
    * Jika sync dilakukan di hari bursa aktif (**Senin – Jumat**), tanggal tetap sesuai hari transaksi.
* **Pengembalian Penanganan Zona Waktu ke Semula:**
  * Menghapus pemaksaan pengubahan setelan timezone Spreadsheet (`setSpreadsheetTimeZone`) agar tidak menggeser tampilan tanggal pada data riwayat (*records*) eksisting.
  * Fungsi parsing tanggal `parseDateToYMD` kembali mengikuti konfigurasi bawaan Spreadsheet pengguna secara proporsional.

---

## 📌 Versi 1.3.3
* **Penguncian Zona Waktu Baku UTC+7 / WIB (Asia/Jakarta):**
  * **Standarisasi Ekstensi Browser (`content.js`):** Seluruh penanggalan ekspor file Excel (`.xlsx`) dan pengiriman data ke Google Sheets dikunci menggunakan `Intl.DateTimeFormat` dengan zona waktu paten `Asia/Jakarta` (WIB / UTC+7). Hal ini mengeliminasi masalah pergeseran tanggal ke hari kemarin saat pengambilan data dilakukan di dini hari (antara pukul 00:00 - 06:59 WIB) yang sebelumnya terpengaruh konversi UTC (`toISOString`).
  * **Penguncian Otomatis Spreadsheet (`ensureWIBTimeZone`):** Google Apps Script secara otomatis mengunci konfigurasi zona waktu Spreadsheet ke `Asia/Jakarta` (`ss.setSpreadsheetTimeZone("Asia/Jakarta")`) baik saat menerima sinkronisasi data (`doPost`), setup template awal (`setupTemplateViews`), pembuatan kalender (`setupCalendarSheetStructure`), maupun refresh tampilan (`updateAllViews`).
  * **Parsing & Penentuan Hari Bursa Presisi:** Fungsi `parseDateToYMD`, `getIndonesianDay`, serta indeks bulan kalender kini diproses secara eksplisit menggunakan zona waktu `Asia/Jakarta`, memastikan tanggal dan nama hari (Senin - Jumat) selalu konsisten dan akurat.

---

## 📌 Versi 1.3.2
* **Perbaikan Kalender Perdagangan Baku (Senin - Jumat) & Penyelarasan Tanggal:**
  * **Sinkronisasi Hari Bursa yang Sebenarnya:** Memperbaiki perhitungan kalender agar kolom *Senin - Jumat* tepat sesuai tanggal kalender masehi yang sesungguhnya (contoh: pada November 2026, tanggal 1 adalah hari Minggu sehingga hari Senin perdagangan pertama jatuh pada tanggal **2026-11-02**, bukan 2026-11-01).
  * **Dukungan Minggu Perdagangan Penuh Lintas Bulan:** Jika tanggal 1 jatuh di hari kerja selain Senin (misal: 1 Desember 2026 jatuh di hari Selasa), hari Senin pada minggu bursa tersebut (**2026-11-30**) otomatis dimunculkan dan seluruh datanya dimasukkan ke dalam kalender secara utuh.
  * **Proteksi Geseran Zona Waktu (Zero-Timezone Offset):** Pembuatan dan pembacaan tanggal kalender diproteksi dengan format jam siang (12:00 tengah hari) dan ekstraksi tanggal lokal mandiri (`formatDateYMD`), menjamin 100% tanggal tidak akan pernah melompat/bergeser -1 hari akibat perbedaan zona waktu server (WIB, WITA, WIT, UTC).

---

## 📌 Versi 1.3.1
* **Format Bintang Ringkas & Hemat Ruang (`2⭐`, `3⭐`):**
  * Tampilan saham yang lolos multi-screener pada kalender disederhanakan menjadi format angka bintang yang bersih: **`2⭐`** (lolos 2 screener), **`3⭐`** (lolos 3 screener), **`4⭐`**, dst.
  * Menggantikan format deretan bintang bertumpuk (`⭐⭐⭐`) agar tampilan sel rapi dan tidak memakan lebar kolom.
  * Legenda sel `G8:K8` di sheet `calendar_view` diperbarui menjadi: `⭐ Bintang = irisan screener di hari tsb (2⭐ = 2 screener, 3⭐ = 3 screener, dst.)`.
* **Penyempurnaan Dialog Update Script & Indikator Status Mutakhir:**
  * Jendela pop-up `🔄 Update Script` kini menyajikan status visual yang tegas dan bersih:
    * **Jika Sudah Versi Terbaru:** Menampilkan kartu hijau hero **`✅ SCRIPT SUDAH TERBARU`**, tabel perbandingan versi terpasang vs GitHub, ringkasan fitur aktif, dan menyembunyikan kode sumber ke dalam menu lipat (*accordion*) dengan tombol **`✅ Selesai (Tutup Jendela)`**.
    * **Notifikasi Toast Otomatis:** Di pojok kanan bawah spreadsheet langsung muncul toast konfirmasi `✅ Script Up to Date: Script sudah versi terbaru (v1.3.1)!`.

---

## 📌 Versi 1.3.0
* **Filter Mode Khusus Irisan di Dropdown `G6`:**
  * Penambahan opsi **`⭐ HANYA IRISAN (≥ 2 SCREENER)`** pada dropdown kategori screener (`G6`). Saat opsi ini dipilih, kalender otomatis menyaring dan **hanya memunculkan saham yang lolos minimal 2 strategi screener** di hari tersebut (saham 1 screener otomatis disembunyikan).
* **Penghitungan Bintang Lintas Kategori (Global):**
  * Bintang dihitung dari seluruh screener unik harian emiten. Jika memfilter kategori tertentu (misal: *Momentum*), saham momentum yang juga lolos screener di kategori lain tetap menampilkan bintang aslinya.
* **Deteksi Header Kolom Dinamis:**
  * `calendar_view`, `screener_dashboard`, dan `screener_records` kini membaca letak kolom secara dinamis berdasarkan baris header 1 (`Tanggal`, `Nama Screener`, `Kategori`, `Emiten`), sehingga aman dan fleksibel jika posisi kolom bergeser.

---

## 📌 Versi 1.2.0
* **Pengecekan Versi Script Otomatis (Live GitHub Sync):**
  * Modal popup `🔄 Update Script` di toolbar Spreadsheet secara langsung mencocokkan versi script lokal dengan kode resmi di repositori GitHub.
  * Menampilkan badge **`✅ Script Up to Date`** jika sudah mutakhir, atau **`⚡ Update Tersedia`** jika ada versi baru beserta 1 tombol **"📋 Salin Seluruh Kode Script Terbaru"**.
* **Pertukaran Posisi Legenda Baris 7 & 8:**
  * Baris 7 (`G7:K7`): `🟢 Emiten hijau = muncul ≥ 2 kali dalam bulan ini`.
  * Baris 8 (`G8:K8`): Keterangan simbol bintang irisan screener.

---

## 📌 Versi 1.1.0
* **Screener Dashboard Tabel Mandiri per Kategori:**
  * Menyajikan tabel terpisah untuk setiap kategori strategi lengkap dengan banner warna pembeda, mempermudah pembacaan statistik dan frekuensi saham per strategi.
* **Standarisasi Urutan Menu Toolbar:**
  * `🚀 Stockbit Tools` disusun berurutan: 1) `✨ Setup Awal / Reset`, 2) `🔄 Update Script`, 3) `🔄 Refresh Tampilan`.
* **Dukungan 7 Kategori Movers:**
  * Penambahan checklist `Net Foreign Buy` dan `Net Foreign Sell` pada baris 7 & 8 kalender Movers.
