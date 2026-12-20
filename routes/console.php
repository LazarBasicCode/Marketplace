<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Jalankan `php artisan schedule:work` (lokal) atau cron `schedule:run` (server).
\Illuminate\Support\Facades\Schedule::command('orders:sweep')->everyMinute();
