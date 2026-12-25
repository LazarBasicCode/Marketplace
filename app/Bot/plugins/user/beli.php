<?php

use App\Bot\Bot;
use App\Models\Item;

return [
    'info' => 'Beli produk',
    'format' => 'ID',
    'run' => function (string $args, array $ctx) {
        $item = ctype_digit($args) ? Item::where('status', 'aktif')->where('stok', '>', 0)->find($args) : null;
        if (! $item) {
            return 'Produk tidak ditemukan. Ketik .produk lalu .beli ID';
        }
        if (! $ctx['owner']) {
            return 'Nomor admin belum diatur.';
        }
        $link = "https://wa.me/{$ctx['owner']}?text=".rawurlencode("Halo admin, saya mau beli {$item->nama} (ID {$item->id}).");

        return [
            'text' => "╭┈┈⬡「 *{$item->nama}* 」\n┃ ✧ Harga : ".Bot::rp($item->harga)."\n┃ ✧ Stok  : {$item->stok}\n╰┈┈⬡\n\n{$item->deskripsi}\n\nLanjut beli, chat admin:\n{$link}",
            'beli' => $link,
        ];
    },
];
