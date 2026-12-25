<?php

use App\Bot\Bot;
use App\Models\Item;
use App\Support\Audit;

return [
    'info' => 'Edit produk',
    'format' => 'ID | kolom | nilai',
    'run' => function (string $args) {
        [$id, $kolom, $nilai] = array_pad(array_map('trim', explode('|', $args, 3)), 3, '');
        $item = ctype_digit($id) ? Item::find($id) : null;
        $valid = match (strtolower($kolom)) {
            'nama' => $nilai !== '' && mb_strlen($nilai) <= 255,
            'harga', 'stok' => ctype_digit($nilai),
            'deskripsi' => true,
            'status' => in_array($nilai, ['aktif', 'disembunyikan'], true),
            default => false,
        };
        if (! $item || ! $valid) {
            return 'Format: .edit ID | nama/harga/stok/deskripsi/status | nilai';
        }
        $item->update([strtolower($kolom) => $nilai]);
        Audit::log(Bot::admin(), 'item.ubah', $item->nama.' (via WA)');

        return "{$item->nama}: {$kolom} diperbarui.";
    },
];
