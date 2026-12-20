<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Item;
use App\Models\Order;
use App\Models\User;
use Illuminate\Database\Seeder;

// php artisan db:seed --class=DemoSeeder  (data contoh agar Shop & Pesanan tidak kosong)
class DemoSeeder extends Seeder
{
    public function run(): void
    {
        $buyer = User::firstOrCreate(['username' => 'pembelidemo'], [
            'nama' => 'Pembeli Demo', 'email' => 'buyer@itemstore.test', 'password' => bcrypt('password123'),
            'role' => 'pembeli',
        ]);

        $cats = Category::pluck('id', 'nama');
        $data = [
            ['Voucher Google Play 100K', 'Voucher Game', 98000, 25], ['Top Up Diamond 500', 'Top Up', 75000, 40],
            ['Akun Mobile Legends Epic', 'Akun Game', 350000, 3], ['Skin Langka Valorant', 'Item In-Game', 220000, 8],
            ['Netflix Premium 1 Bulan', 'Aplikasi Premium', 45000, 15], ['Spotify Premium 3 Bulan', 'Aplikasi Premium', 60000, 0],
            ['Voucher Steam 120K', 'Voucher Game', 115000, 12], ['Top Up Genesis Crystal', 'Top Up', 160000, 30],
        ];
        $items = collect($data)->map(fn ($d) => Item::firstOrCreate(['nama' => $d[0]], [
            'category_id' => $cats[$d[1]] ?? null, 'harga' => $d[2], 'stok' => $d[3],
            'deskripsi' => 'Proses cepat, dikirim setelah pembayaran dikonfirmasi.',
            'label_data_pembeli' => 'ID Game / Email tujuan', 'wajib_diisi' => true, 'status' => 'aktif',
        ]));

        foreach (['menunggu_pembayaran', 'menunggu_konfirmasi', 'diproses', 'dikirim', 'selesai', 'dibatalkan'] as $n => $status) {
            $it = $items[$n];
            $unik = 11 + $n * 7;
            $order = Order::firstOrCreate(['kode_pesanan' => 'INV-DEMO-'.($n + 1)], [
                'pembeli_id' => $buyer->id, 'subtotal' => $it->harga, 'kode_unik' => $unik,
                'total' => $it->harga + $unik, 'qris_snapshot' => 'demo.png', 'status' => $status,
                'batas_bayar' => now()->addMinutes(55),
            ]);
            $order->items()->firstOrCreate(['nama_item' => $it->nama], [
                'item_id' => $it->id, 'harga_satuan' => $it->harga, 'jumlah' => 1, 'subtotal' => $it->harga,
            ]);
        }
    }
}
