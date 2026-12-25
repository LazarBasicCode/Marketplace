<?php

use App\Models\StoreSetting;

return [
    'info' => 'Info toko',
    'run' => function () {
        $s = StoreSetting::current();

        return "*{$s->nama_toko}*\nStatus: ".($s->is_open ? 'Buka' : 'Tutup')
            .($s->jam_operasional ? "\nJam: {$s->jam_operasional}" : '')
            .($s->kontak_wa ? "\nKontak: {$s->kontak_wa}" : '');
    },
];
