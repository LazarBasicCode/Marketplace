<?php

use App\Bot\Bot;
use App\Models\Item;

return [
    'info' => 'Daftar produk',
    'run' => function () {
        $items = Item::where('status', 'aktif')->where('stok', '>', 0)->latest()->limit(15)->get();

        return $items->isEmpty() ? 'Belum ada produk tersedia.'
            : "*Produk tersedia*\n".$items->map(fn ($i) => "✧ [{$i->id}] {$i->nama}\n   ".Bot::rp($i->harga)." · stok {$i->stok}")->implode("\n")."\n\nBeli: ketik .beli ID";
    },
];
