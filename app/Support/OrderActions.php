<?php

namespace App\Support;

use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\DB;

// Aturan terima/tolak/kirim. Dipakai website DAN bot, jadi cukup diubah di sini.
// Mengembalikan pesan error, atau null kalau berhasil.
class OrderActions
{
    public static function terima(Order $order, User $dev): ?string
    {
        return self::konfirmasi($order, $dev, null);
    }

    public static function tolak(Order $order, User $dev, string $alasan): ?string
    {
        return self::konfirmasi($order, $dev, $alasan);
    }

    public static function kirim(Order $order, User $dev, string $pesan): ?string
    {
        if ($order->status !== 'diproses') {
            return 'Pesanan belum diproses.';
        }
        DB::transaction(function () use ($order, $pesan) {
            foreach ($order->items as $i) {
                $i->update(['catatan_dev' => $pesan]);
            }
            $order->update(['status' => 'dikirim', 'dikirim_pada' => now(), 'selesai_otomatis_pada' => now()->addHours(48)]);
        });
        WaSender::notifyOrder($order, 'dikirim');
        Audit::log($dev, 'pesanan.kirim', $order->kode_pesanan);

        return null;
    }

    private static function konfirmasi(Order $order, User $dev, ?string $alasan): ?string
    {
        if ($order->status !== 'menunggu_konfirmasi') {
            return 'Pesanan tidak sedang menunggu konfirmasi.';
        }
        $ok = $alasan === null;
        DB::transaction(function () use ($order, $dev, $alasan, $ok) {
            $order->payments()->where('status', 'menunggu')->update([
                'status' => $ok ? 'diterima' : 'ditolak', 'catatan' => $alasan,
                'dikonfirmasi_oleh' => $dev->id, 'dikonfirmasi_pada' => now(),
            ]);
            $order->update(['status' => $ok ? 'diproses' : 'ditolak']);
        });
        WaSender::notifyOrder($order, $ok ? 'diterima' : 'ditolak');
        Audit::log($dev, $ok ? 'pesanan.terima' : 'pesanan.tolak', $order->kode_pesanan.($ok ? '' : ': '.$alasan));

        return null;
    }
}
