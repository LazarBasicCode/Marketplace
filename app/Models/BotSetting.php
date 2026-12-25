<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

// Satu baris saja: pengaturan bot WhatsApp milik Dev.
class BotSetting extends Model
{
    public const TEMPLATES = [
        'diterima' => "Halo {nama}, pembayaran pesanan {kode} sudah diterima. Pesananmu sedang diproses.",
        'ditolak' => "Halo {nama}, bukti bayar pesanan {kode} ditolak. Cek halaman Pesanan untuk upload ulang.",
        'dikirim' => "Halo {nama}, pesanan {kode} sudah dikirim. Cek halaman Pesanan di website.",
        'bukti_masuk' => "Ada bukti bayar baru dari {nama}, menunggu konfirmasimu.",
        'pesanan_baru' => "Ada pesanan baru dari {nama}, belum dibayar.",
        'penutup' => "Terima kasih sudah belanja. Ketik .menu kalau butuh bantuan.",
    ];

    protected $guarded = [];

    protected function casts(): array
    {
        return ['balas_perintah' => 'boolean', 'tolak_telepon' => 'boolean', 'kirim_gambar' => 'boolean', 'kirim_audio' => 'boolean', 'notif_aktif' => 'boolean', 'templates' => 'array'];
    }

    public static function current(): self
    {
        return static::first() ?? static::create()->refresh();
    }

    public function template(string $key): string
    {
        return ($this->templates[$key] ?? null) ?: self::TEMPLATES[$key];
    }
}
