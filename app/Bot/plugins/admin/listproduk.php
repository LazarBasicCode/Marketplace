<?php

use App\Bot\Bot;
use App\Models\Item;

return [
    'info' => 'Daftar ID produk',
    'run' => fn () => Item::latest()->limit(30)->get()
        ->map(fn ($i) => "[{$i->id}] {$i->nama} — ".Bot::rp($i->harga).", stok {$i->stok}, {$i->status}")->implode("\n") ?: 'Belum ada produk.',
];
