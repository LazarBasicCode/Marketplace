<?php

use App\Bot\Bot;
use App\Support\OrderActions;

return [
    'info' => 'Kirim item ke pembeli',
    'format' => 'KODE data',
    'run' => function (string $args) {
        [$order, $isi] = Bot::order($args);
        if (! $order || $isi === '' || mb_strlen($isi) > 2000) {
            return 'Cek kode pesanan. Format: .kirim KODE data';
        }

        return OrderActions::kirim($order, Bot::admin(), $isi) ?? "Pesanan {$order->kode_pesanan} dikirim.";
    },
];
