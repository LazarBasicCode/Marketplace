<?php

use App\Bot\Bot;
use App\Models\Order;

return [
    'info' => 'Menunggu konfirmasi',
    'run' => function () {
        $orders = Order::with('pembeli')->where('status', 'menunggu_konfirmasi')->oldest()->limit(10)->get();

        return $orders->isEmpty() ? 'Tidak ada antrian.'
            : "*Menunggu konfirmasi*\n".$orders->map(fn ($o) => "✧ {$o->kode_pesanan} — {$o->pembeli?->username} (".Bot::rp($o->total).')')->implode("\n");
    },
];
