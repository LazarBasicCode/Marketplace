<?php

use App\Bot\Bot;
use App\Support\OrderActions;

return [
    'info' => 'Terima pembayaran',
    'format' => 'KODE',
    'run' => function (string $args) {
        [$order, $isi] = Bot::order($args);
        if (! $order) {
            return 'Cek kode pesanan. Format: .terima KODE';
        }

        return OrderActions::terima($order, Bot::admin()) ?? "Diterima. Kirim item: .kirim {$order->kode_pesanan} data";
    },
];
