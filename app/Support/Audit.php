<?php

namespace App\Support;

use App\Models\ActivityLog;
use App\Models\User;

class Audit
{
    // Catat tindakan penting (terutama aksi Dev) ke activity_logs.
    public static function log(?User $user, string $aksi, ?string $keterangan = null): void
    {
        ActivityLog::create([
            'user_id' => $user?->id,
            'aksi' => $aksi,
            'keterangan' => $keterangan,
            'ip_address' => request()->ip(),
        ]);
    }
}
