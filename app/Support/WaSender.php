<?php

namespace App\Support;

use App\Models\BotSetting;
use App\Models\Order;
use App\Models\UserSetting;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class WaSender
{
    public static function call(string $method, string $path, array $data = []): array
    {
        try {
            $http = Http::withHeaders(['x-token' => (string) config('services.wa.token')])->timeout(30);
            $url = rtrim(config('services.wa.url'), '/').$path;
            $res = $method === 'get' ? $http->get($url) : $http->post($url, $data);

            return ['ok' => $res->successful()] + ($res->json() ?? []);
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => 'Service WA tidak bisa dihubungi.'];
        }
    }

    public static function normalize(?string $number): ?string
    {
        $n = preg_replace('/\D/', '', (string) $number);
        if (str_starts_with($n, '0')) {
            $n = '62'.substr($n, 1);
        }

        return strlen($n) >= 8 ? $n : null;
    }

    public static function send(string $number, string $text, ?string $image = null): array
    {
        $bot = BotSetting::current();
        $disk = Storage::disk('public');
        $data = ['number' => $number, 'text' => "──── 「 *{$bot->nama_bot}* 」 ────\n\n{$text}".($bot->footer ? "\n\n_{$bot->footer}_" : '')];

        if ($bot->kirim_gambar && $bot->gambar && $disk->exists($bot->gambar)) {
            $data['image'] = base64_encode($disk->get($bot->gambar));
        }
        if ($image !== null) {
            $data['image'] = $image;
        }
        if ($bot->kirim_audio && $bot->audio && $disk->exists($bot->audio)) {
            $data['audio'] = base64_encode($disk->get($bot->audio));
            $data['audioMime'] = $disk->mimeType($bot->audio);
        }

        return self::call('post', '/send', $data);
    }

    // Dikirim setelah response, jadi halaman tidak menunggu WhatsApp.
    public static function notifyOrder(Order $order, string $event): void
    {
        $orderId = $order->id;
        dispatch(function () use ($orderId, $event) {
            $bot = BotSetting::current();
            $order = Order::with(['pembeli', 'items', 'payments'])->find($orderId);
            if (! $bot->notif_aktif || ! $order?->pembeli) {
                return;
            }

            $toDev = in_array($event, ['bukti_masuk', 'pesanan_baru'], true);
            if ($toDev) {
                $number = self::normalize($bot->nomor_dev);
            } else {
                // Hormati pilihan notifikasi pembeli di Settings.
                $pref = $event === 'dikirim' ? 'notif_pesanan' : 'notif_pembayaran';
                if (! (UserSetting::forUser($order->pembeli)->refresh()->$pref)) {
                    return;
                }
                $number = self::normalize($order->pembeli->no_wa);
            }
            if (! $number) {
                return;
            }

            $text = self::message($bot, $order, $event);
            $image = null;
            $proof = $event === 'bukti_masuk' ? $order->payments->last()?->bukti_bayar : null;
            if ($proof && Storage::disk('local')->exists($proof)) {
                $image = base64_encode(Storage::disk('local')->get($proof));
            }
            $result = self::send($number, $text, $image);
            if (! $result['ok']) {
                Log::warning('Notifikasi WA gagal', ['order' => $orderId, 'error' => $result['error'] ?? null]);
            }
        })->afterResponse();
    }

    // Susunan: pembuka, rincian, input Dev (saat dikirim), penutup.
    public static function message(BotSetting $bot, Order $order, string $event): string
    {
        $vars = [
            '{nama}' => $order->pembeli->nama,
            '{kode}' => $order->kode_pesanan,
            '{total}' => number_format($order->total, 0, ',', '.'),
        ];
        $title = [
            'pesanan_baru' => 'PESANAN BARU', 'bukti_masuk' => 'MENUNGGU KONFIRMASI', 'diterima' => 'PEMBAYARAN DITERIMA',
            'ditolak' => 'PEMBAYARAN DITOLAK', 'dikirim' => 'PESANAN DIKIRIM',
        ][$event];
        $box = "╭┈┈⬡「 *{$title}* 」\n┃ ✧ Kode  : {$order->kode_pesanan}\n"
            .$order->items->map(fn ($i) => "┃ ✧ Item  : {$i->nama_item} x{$i->jumlah}\n")->implode('')
            ."┃ ✧ Total : Rp {$vars['{total}']}\n╰┈┈⬡";
        $parts = [strtr($bot->template($event), $vars), $box];

        if ($event === 'dikirim') {
            $input = $order->items->pluck('catatan_dev')->filter()->unique()->implode("\n");
            $parts[] = "—–·「 *DATA PESANAN* 」·–—\n{$input}";
        }
        if ($event === 'ditolak') {
            $parts[] = 'Alasan: '.($order->payments->where('status', 'ditolak')->last()?->catatan ?? '-');
        }
        if ($event === 'bukti_masuk') {
            $parts[] = "Balas:\n.terima {$order->kode_pesanan}\n.tolak {$order->kode_pesanan} alasan";
        } elseif ($event !== 'pesanan_baru') {
            $parts[] = strtr($bot->template('penutup'), $vars);
        }

        return implode("\n\n", $parts);
    }
}
