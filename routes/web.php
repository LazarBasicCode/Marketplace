<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\BackupController;
use App\Http\Controllers\BotController;
use App\Http\Controllers\CartController;
use App\Http\Controllers\ContactController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ItemController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\SettingsController;
use App\Http\Controllers\ShopController;
use App\Http\Controllers\StoreSettingController;
use Illuminate\Support\Facades\Route;

// Publik: tamu langsung masuk ke dashboard dan boleh melihat Shop dan Contact Dev.
Route::get('/', [DashboardController::class, 'index'])->name('dashboard');
Route::get('/dashboard', fn () => redirect()->route('dashboard'));
Route::get('/shop', [ShopController::class, 'index'])->name('shop.index');
Route::get('/kontak', [ContactController::class, 'index'])->name('contact.index');
Route::get('/media/{dir}/{file}', [MediaController::class, 'show'])->where('file', '[A-Za-z0-9._-]+')->name('media.show');

// Dipanggil wa-service, diamankan dengan token.
Route::post('/wa/inbound', \App\Http\Controllers\WaInboundController::class)->middleware('throttle:60,1');

// Login wajib (middleware role juga memblokir akun blacklist).
Route::middleware('role:pembeli,dev')->group(function () {
    Route::post('/kontak/laporan', [ContactController::class, 'report'])->name('contact.report');

    Route::get('/profile', [SettingsController::class, 'index'])->name('profile.edit');
    Route::patch('/settings/profil', [SettingsController::class, 'profile'])->name('settings.profile');
    Route::put('/settings/password', [SettingsController::class, 'password'])->name('settings.password');
    Route::patch('/settings/tampilan', [SettingsController::class, 'prefs'])->name('settings.prefs');
    Route::post('/settings/perangkat', [SettingsController::class, 'sessions'])->name('settings.sessions');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    Route::get('/pesanan', [OrderController::class, 'index'])->name('orders.index');
    Route::get('/pesanan/{order}/bukti/{payment}', [OrderController::class, 'buktiShow'])->name('orders.bukti.show');
});

// Khusus pembeli
Route::middleware('role:pembeli')->group(function () {
    Route::get('/keranjang', [CartController::class, 'index'])->name('cart.index');
    Route::post('/keranjang', [CartController::class, 'store'])->name('cart.store');
    Route::patch('/keranjang/{cart}', [CartController::class, 'update'])->name('cart.update');
    Route::delete('/keranjang/{cart}', [CartController::class, 'destroy'])->name('cart.destroy');

    Route::post('/pesanan', [OrderController::class, 'store'])->name('orders.store');
    Route::post('/pesanan/{order}/bukti', [OrderController::class, 'bukti'])->name('orders.bukti');
    Route::post('/pesanan/{order}/batal', [OrderController::class, 'cancel'])->name('orders.cancel');
    Route::post('/pesanan/{order}/selesai', [OrderController::class, 'selesai'])->name('orders.selesai');
});

// Khusus Dev (satu-satunya penjual)
Route::middleware('role:dev')->group(function () {
    Route::get('/kelola-produk', [ItemController::class, 'index'])->name('products.index');
    Route::post('/items', [ItemController::class, 'store'])->name('items.store');
    Route::put('/items/{item}', [ItemController::class, 'update'])->name('items.update');
    Route::patch('/items/{item}/toggle', [ItemController::class, 'toggle'])->name('items.toggle');
    Route::delete('/items/{item}', [ItemController::class, 'destroy'])->name('items.destroy');

    Route::post('/pesanan/{order}/terima', [OrderController::class, 'terima'])->name('orders.terima');
    Route::post('/pesanan/{order}/tolak', [OrderController::class, 'tolak'])->name('orders.tolak');
    Route::post('/pesanan/{order}/kirim', [OrderController::class, 'kirim'])->name('orders.kirim');

    Route::get('/kelola-akun', [AccountController::class, 'index'])->name('accounts.index');
    Route::post('/kelola-akun/{user}/blacklist', [AccountController::class, 'blacklist'])->name('accounts.blacklist');
    Route::post('/kelola-akun/{user}/aktifkan', [AccountController::class, 'unblacklist'])->name('accounts.unblacklist');

    Route::post('/settings/website', [SettingsController::class, 'website'])->name('settings.website');
    Route::get('/pengaturan-toko', [StoreSettingController::class, 'edit'])->name('store.edit');
    Route::post('/pengaturan-toko', [StoreSettingController::class, 'update'])->name('store.update');

    Route::get('/dev/sender', [BotController::class, 'index'])->name('dev.sender');
    Route::get('/dev/sender/status', [BotController::class, 'status'])->name('dev.sender.status');
    Route::post('/dev/sender/pair', [BotController::class, 'pair'])->middleware('throttle:5,1')->name('dev.sender.pair');
    Route::post('/dev/sender/logout', [BotController::class, 'logout'])->name('dev.sender.logout');
    Route::post('/dev/sender/test', [BotController::class, 'test'])->middleware('throttle:10,1')->name('dev.sender.test');
    Route::post('/dev/bot', [BotController::class, 'update'])->name('dev.bot.update');

    Route::get('/backup', [BackupController::class, 'index'])->name('backup.index');
    Route::post('/backup', [BackupController::class, 'store'])->name('backup.store');
    Route::post('/backup/pulihkan', [BackupController::class, 'restore'])->name('backup.restore');
    Route::get('/backup/{file}', [BackupController::class, 'download'])->name('backup.download');
    Route::delete('/backup/{file}', [BackupController::class, 'destroy'])->name('backup.destroy');
});

require __DIR__.'/auth.php';
