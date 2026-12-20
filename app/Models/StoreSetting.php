<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

// Satu baris saja: pengaturan toko milik Dev (QRIS, jam buka, kontak).
class StoreSetting extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return ['is_open' => 'boolean', 'mode_perbaikan' => 'boolean', 'bg_beat' => 'boolean'];
    }

    public static function current(): self
    {
        return static::firstOrCreate([], ['nama_toko' => 'Item Store']);
    }
}
