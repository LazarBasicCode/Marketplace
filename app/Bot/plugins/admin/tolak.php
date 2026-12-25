<?php

use App\Bot\Bot;
use App\Support\OrderActions;

return [
    'info' => 'Tolak pembayaran',
    'format' => 'KODE alasan',
    'run' => function (string $args) {
        [$order, $isi] = Bot::order($args);
        if (! $order || $isi === '' || mb_strlen($isi) > 255) {
            return 'Cek kode pesanan. Format: .tolak KODE alasan';
        }

        return OrderActions::tolak($order, Bot::admin(), $isi) ?? "Pesanan {$order->kode_pesanan} ditolak.";
    },
];
