<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0f0c29,50:7b2ff7,100:f107a3&height=200&section=header" width="100%" alt="">

# Item Store

### Toko item digital dengan pembayaran QRIS dan bot WhatsApp

<img src="https://img.shields.io/badge/Laravel-13-FF2D20?style=for-the-badge&logo=laravel&logoColor=white" alt="Laravel">
<img src="https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white" alt="React">
<img src="https://img.shields.io/badge/Inertia-2-9553E9?style=for-the-badge&logo=inertia&logoColor=white" alt="Inertia">
<img src="https://img.shields.io/badge/Tailwind-4-0EA5E9?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind">
<img src="https://img.shields.io/badge/WhatsApp-Bot-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" alt="WhatsApp">

[✨ Fitur](#fitur) · [🚀 Menjalankan](#menjalankan-development) · [🤖 Bot](#bot-whatsapp) · [🔐 Keamanan](#keamanan)

</div>

---

## Alur pesanan

```mermaid
flowchart LR
    A[🛒 Checkout] --> B[📤 Upload bukti]
    B --> C{Admin cek}
    C -->|Terima| D[📦 Diproses]
    C -->|Tolak| B
    D --> E[🚚 Dikirim]
    E --> F[✅ Selesai]
```

Admin dan pembeli mendapat notifikasi WhatsApp di tiap tahap penting.

## Fitur

**Pembeli**
- Daftar dan login, katalog produk, keranjang, checkout
- Upload bukti bayar, riwayat dan status pesanan
- Laporan atau kontak toko, pengaturan profil, tampilan, dan perangkat

**Admin (role `dev`)**
- Kelola produk dan akun (blacklist)
- Terima, tolak, dan kirim pesanan
- Pengaturan toko, QRIS, background, musik, pengumuman, mode perbaikan
- Backup dan pemulihan data
- Menu **Sender** dan pengaturan **Bot WA**

## Kebutuhan

- PHP 8.3+ dan Composer
- Node.js 20.19+
- SQLite (bawaan) atau database lain yang didukung Laravel

## Menjalankan (development)

```bash
node start.mjs
php artisan db:seed   # sekali saja, di terminal lain, untuk database kosong
```

`start.mjs` memasang paket yang belum ada, menyiapkan `.env`, menjalankan migrasi, lalu menyalakan Laravel, Vite, dan sender. Buka <http://localhost:8000>.

Untuk pembatalan otomatis pesanan yang lewat batas bayar dan penyelesaian otomatis pesanan, jalankan juga:

```bash
php artisan schedule:work
```

Akun admin dari seeder: `dev@itemstore.test` / `password123`. **Segera ganti password ini.**

## Bot WhatsApp

1. Login sebagai admin, buka menu **Sender**, lalu scan QR atau minta kode pairing.
2. Di **Settings → Bot WA**, centang notifikasi dan isi **Nomor Dev** (harus beda dari nomor sender).
3. Pembeli mengisi **No. WhatsApp** di profil agar menerima notifikasi.

| Perintah | Untuk | Fungsi |
|---|---|---|
| `.menu` | Semua | Daftar perintah |
| `.produk` | Semua | Daftar produk |
| `.beli ID` | Semua | Arahkan ke chat admin (belum membuat pesanan) |
| `.toko` | Semua | Status dan kontak toko |
| `.pesanan` | Semua | Status pesanan milik nomor tersebut |
| `.ping` | Semua | Cek bot |
| `.terima KODE` | Admin | Terima pembayaran |
| `.tolak KODE alasan` | Admin | Tolak pembayaran |
| `.kirim KODE data` | Admin | Kirim item ke pembeli |
| `.antrian`, `.stats` | Admin | Antrean konfirmasi dan ringkasan |
| `.listproduk` | Admin | Produk beserta ID |
| `.tambah nama \| harga \| stok \| deskripsi` | Admin | Tambah produk |
| `.edit ID \| kolom \| nilai` | Admin | Ubah produk |

### Menambah perintah

Buat satu file di `app/Bot/plugins/user/` atau `app/Bot/plugins/admin/`. Nama file menjadi nama perintah.

```php
<?php

return [
    'info' => 'Cek jam',
    'run' => fn () => 'Sekarang jam '.now('Asia/Jakarta')->format('H:i').' WIB',
];
```

Perintah otomatis muncul di `.menu`. Tambahkan `'format' => 'ID'` jika perintah butuh ketikan tambahan.

## Struktur penting

| Lokasi | Isi |
|---|---|
| `app/Bot/` | Plugin perintah bot |
| `app/Support/OrderActions.php` | Aturan terima, tolak, kirim (website dan bot) |
| `app/Support/WaSender.php` | Susunan notifikasi WhatsApp |
| `wa-service/server.js` | Koneksi WhatsApp dan tampilan pesan |
| `resources/js/Pages/` | Halaman website |

## Keamanan

- Jangan commit `.env`, `database/*.sqlite`, isi `storage/app/`, atau `wa-service/session/`.
- `wa-service` hanya mendengarkan di `127.0.0.1` dan memakai `WA_SERVICE_TOKEN`. Jangan dibuka ke internet.
- Bot memakai library WhatsApp tidak resmi, sehingga nomor bisa diblokir. Pakai nomor cadangan.
- Periksa mutasi rekening sebelum menerima pembayaran.

## Production

`start.mjs` hanya untuk development. Di server: set `APP_ENV=production`, `APP_DEBUG=false`, dan `APP_URL` ke domain asli, jalankan `npm run build`, pakai web server (Nginx atau Apache) dengan HTTPS, jalankan `wa-service` dengan PM2, dan pasang cron untuk `php artisan schedule:run` setiap menit.

---

<div align="center">

<sub>Dibuat dengan 💜 memakai Laravel dan React</sub>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:f107a3,50:7b2ff7,100:0f0c29&height=100&section=footer" width="100%" alt="">

</div>
