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
        'status', 'alasan_blacklist',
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

    public function orders()
    {
        return $this->hasMany(Order::class, 'pembeli_id');
    }

    public function isDev(): bool
    {
        return $this->role === 'dev';
    }

    // Relasi ke Pengaturan User
    public function settings()
    {
        return $this->hasOne(UserSetting::class);
    }
}
