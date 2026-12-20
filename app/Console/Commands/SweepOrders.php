<?php

namespace App\Console\Commands;

use App\Http\Controllers\OrderController;
use App\Models\Order;
use Illuminate\Console\Command;

class SweepOrders extends Command
{
    protected $signature = 'orders:sweep';
    protected $description = 'Batalkan pesanan yang lewat batas bayar dan selesaikan otomatis pesanan 48 jam setelah dikirim';

    public function handle(): int
    {
        // Pesanan yang sudah upload bukti tidak batal otomatis.
        $expired = Order::with('items')->where('status', 'menunggu_pembayaran')
            ->where('jumlah_upload_bukti', 0)->where('batas_bayar', '<', now())->get();
        foreach ($expired as $o) {
            OrderController::cancelAndRestock($o);
        }

        $done = Order::where('status', 'dikirim')->where('selesai_otomatis_pada', '<', now())->update(['status' => 'selesai']);
        $this->info("Dibatalkan: {$expired->count()}, selesai otomatis: {$done}");

        return self::SUCCESS;
    }
}
