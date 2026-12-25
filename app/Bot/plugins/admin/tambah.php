<?php

use App\Bot\Bot;
use App\Models\Item;
use App\Support\Audit;

return [
    'info' => 'Tambah produk',
    'format' => 'nama | harga | stok | deskripsi',
    'run' => function (string $args) {
        [$nama, $harga, $stok, $deskripsi] = array_pad(array_map('trim', explode('|', $args, 4)), 4, '');
        if ($nama === '' || mb_strlen($nama) > 255 || ! ctype_digit($harga) || ! ctype_digit($stok)) {
            return 'Format: .tambah nama | harga | stok | deskripsi (harga dan stok angka saja)';
        }
        $item = Item::create(compact('nama', 'harga', 'stok', 'deskripsi') + ['status' => 'aktif']);
        Audit::log(Bot::admin(), 'item.tambah', $nama.' (via WA)');

        return "Produk ditambahkan dengan ID {$item->id}. Foto bisa diunggah di website.";
    },
];
