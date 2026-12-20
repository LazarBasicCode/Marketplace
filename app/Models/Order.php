<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return ['batas_bayar' => 'datetime', 'dikirim_pada' => 'datetime', 'selesai_otomatis_pada' => 'datetime'];
    }

    public function pembeli() { return $this->belongsTo(User::class, 'pembeli_id'); }
    public function items() { return $this->hasMany(OrderItem::class); }
    public function payments() { return $this->hasMany(Payment::class); }
}
