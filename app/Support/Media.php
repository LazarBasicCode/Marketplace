<?php

namespace App\Support;

class Media
{
    // 'qris/abc.jpg' -> /media/qris/abc.jpg (lewat MediaController, tanpa symlink storage).
    public static function url(?string $path): ?string
    {
        if (! $path || ! str_contains($path, '/')) {
            return null;
        }
        [$dir, $file] = explode('/', $path, 2);

        return route('media.show', ['dir' => $dir, 'file' => basename($file)], false);
    }
}
