<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserSetting extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return [
            'animations_enabled' => 'boolean', 'notif_pesanan' => 'boolean',
            'notif_pembayaran' => 'boolean', 'notif_promo' => 'boolean', 'privacy_settings' => 'array',
        ];
    }

    public static function forUser(User $user): self
    {
        return static::firstOrCreate(['user_id' => $user->id]);
    }
}
