<?php

namespace App\Bot;

use App\Models\Order;
use App\Models\User;

// Pemuat plugin dan fungsi bantu. Jarang perlu diubah.
class Bot
{
    // Setiap file di plugins/user dan plugins/admin adalah satu perintah.
    public static function plugins(): array
    {
        $plugins = [];
        foreach (['user', 'admin'] as $folder) {
            foreach (glob(__DIR__."/plugins/{$folder}/*.php") as $file) {
                $name = basename($file, '.php');
                $plugins[$name] = require $file;
                $plugins[$name]['admin'] = $folder === 'admin';
            }
        }

        return $plugins;
    }

    public static function rp(int|float|string $n): string
    {
        return 'Rp '.number_format((float) $n, 0, ',', '.');
    }

    public static function admin(): User
    {
        return User::where('role', 'dev')->firstOrFail();
    }

    // Ambil "KODE sisa teks".
    public static function order(string $args): array
    {
        [$kode, $isi] = array_pad(preg_split('/\s+/', $args, 2), 2, '');

        return [Order::with('items')->where('kode_pesanan', strtoupper($kode))->first(), trim($isi)];
    }
}
