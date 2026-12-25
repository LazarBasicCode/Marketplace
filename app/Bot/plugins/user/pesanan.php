<?php

use App\Bot\Bot;
use App\Models\Order;
use App\Models\User;
use App\Support\WaSender;

return [
    'info' => 'Status pesananmu',
    'run' => function (string $args, array $ctx) {
        $users = User::whereNotNull('no_wa')->get(['id', 'no_wa'])
            ->filter(fn ($u) => WaSender::normalize($u->no_wa) === $ctx['number']);
        // Nomor dipakai lebih dari satu akun: jangan tebak, supaya pesanan orang lain tidak terbuka.
        if ($users->count() !== 1) {
            return 'Nomor ini belum terhubung ke satu akun. Cek No. WhatsApp di profil website.';
        }
        $orders = Order::where('pembeli_id', $users->first()->id)->latest()->limit(5)->get();

        return $orders->isEmpty() ? 'Belum ada pesanan.'
            : "*Pesanan terakhir*\n".$orders->map(fn ($o) => "✧ {$o->kode_pesanan} — ".str_replace('_', ' ', $o->status).' ('.Bot::rp($o->total).')')->implode("\n");
    },
];
