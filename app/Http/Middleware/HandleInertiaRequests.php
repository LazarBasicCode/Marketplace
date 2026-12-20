<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user(),
            ],
            'prefs' => fn () => $request->user() ? \App\Models\UserSetting::forUser($request->user())->only([
                'theme_mode', 'accent_color', 'font_size', 'product_layout', 'button_style', 'animations_enabled',
                'notif_pesanan', 'notif_pembayaran', 'notif_promo',
            ]) : null,
            'flash' => [
                'status' => fn () => $request->session()->get('status'),
                'error' => fn () => $request->session()->get('error'),
            ],
            // Pesanan yang menunggu bukti bayar pertama: ditampilkan sebagai modal QRIS di semua halaman.
            'checkout' => function () use ($request) {
                $user = $request->user();
                if (! $user || $user->isDev()) {
                    return null;
                }
                \App\Http\Controllers\OrderController::expireFor($user->id);
                $o = \App\Http\Controllers\OrderController::pendingFor($user->id);

                return $o ? \App\Http\Controllers\OrderController::checkoutPayload($o) : null;
            },
            // Latar halaman (gambar + lagu) yang diatur Dev; null bila belum diatur.
            'backdrop' => function () {
                $s = \App\Models\StoreSetting::current();
                if (! $s->bg_image && ! $s->bg_lagu) {
                    return null;
                }
                $v = '?v='.$s->updated_at?->timestamp;

                return [
                    'image' => $s->bg_image ? \App\Support\Media::url($s->bg_image).$v : null,
                    'lagu' => $s->bg_lagu ? \App\Support\Media::url($s->bg_lagu).$v : null,
                    'beat' => (bool) $s->bg_beat,
                    'beat_warna' => $s->bg_beat_warna,
                ];
            },
            'cartCount' => fn () => $request->user() && ! $request->user()->isDev()
                ? \App\Models\Cart::where('user_id', $request->user()->id)->count() : 0,
        ];
    }
}
