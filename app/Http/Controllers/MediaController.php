<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

// Menyajikan berkas disk "public" lewat Laravel, jadi gambar tetap tampil walau symlink
// public/storage belum dibuat atau server web menolaknya (403).
class MediaController extends Controller
{
    private const DIRS = ['items', 'qris', 'bg', 'musik', 'bot'];

    public function show(Request $request, string $dir, string $file)
    {
        abort_unless(in_array($dir, self::DIRS, true), 404);
        // QRIS toko hanya untuk yang sudah login (pembeli yang membayar dan Dev).
        abort_if($dir === 'qris' && ! $request->user(), 403);

        abort_if($dir === 'bot' && ! $request->user()?->isDev(), 403);

        $path = $dir.'/'.basename($file);
        $disk = Storage::disk('public');
        abort_unless($disk->exists($path), 404);

        return response()->file($disk->path($path), [
            'Cache-Control' => (in_array($dir, ['qris', 'bot'], true) ? 'private' : 'public').', max-age=3600',
        ]);
    }
}
