<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    use HasFactory, Notifiable, SoftDeletes;

    protected $fillable = [
        'nama', 'username', 'email', 'password', 'role',
        'foto', 'bio', 'tanggal_lahir', 'tempat_lahir',
        'no_wa', 'ig', 'tiktok', 'discord',
        'status', 'alasan_blacklist', 'kode_referral', 'direferensikan_oleh',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'tanggal_lahir' => 'date',
        ];
    }

    // Relasi ke Profil Toko (jika role penjual)
    public function shopProfile()
    {
        return $this->hasOne(ShopProfile::class);
    }

    // Relasi ke Pengaturan User
    public function settings()
    {
        return $this->hasOne(UserSetting::class);
    }
}
