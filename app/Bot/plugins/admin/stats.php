<?php

use App\Models\Item;
use App\Models\Order;
use App\Models\User;

return [
    'info' => 'Ringkasan toko',
    'run' => fn () => "*Ringkasan toko*\nPembeli: ".User::where('role', 'pembeli')->count()
        ."\nProduk aktif: ".Item::where('status', 'aktif')->count()
        ."\nMenunggu konfirmasi: ".Order::where('status', 'menunggu_konfirmasi')->count()
        ."\nDiproses: ".Order::where('status', 'diproses')->count(),
];
