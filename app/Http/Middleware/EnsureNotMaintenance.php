<?php

namespace App\Http\Middleware;

use App\Models\StoreSetting;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

// Mode perbaikan: hanya Dev yang bisa memakai situs. Halaman login tetap terbuka agar Dev bisa masuk.
class EnsureNotMaintenance
{
    public function handle(Request $request, Closure $next): Response
    {
        $on = Cache::rememberForever('store.maintenance', fn () => (bool) StoreSetting::current()->mode_perbaikan);

        if ($on && ! $request->user()?->isDev() && ! $request->is('login', 'logout', 'forgot-password', 'reset-password/*', 'up', 'wa/inbound')) {
            return Inertia::render('Maintenance')->toResponse($request)->setStatusCode(503);
        }

        return $next($request);
    }
}
