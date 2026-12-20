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
            'cartCount' => fn () => $request->user() && ! $request->user()->isDev()
                ? \App\Models\Cart::where('user_id', $request->user()->id)->count() : 0,
        ];
    }
}
