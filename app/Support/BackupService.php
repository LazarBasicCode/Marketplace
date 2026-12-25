<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use RuntimeException;
use ZipArchive;

/**
 * Backup & restore data toko. File = ZIP berisi manifest.json dan data.json.
 * Urutan TABLES penting: tabel induk di atas, agar restore tidak melanggar foreign key.
 */
class BackupService
{
    public const FORMAT = 1;
    public const APP = 'ITEMSTORE';

    public const TABLES = [
        'users' => 'Akun pengguna',
        'store_settings' => 'Pengaturan toko',
        'categories' => 'Kategori',
        'items' => 'Item',
        'carts' => 'Keranjang',
        'orders' => 'Pesanan',
        'order_items' => 'Isi pesanan',
        'payments' => 'Pembayaran',
        'favorites' => 'Favorit',
        'reviews' => 'Ulasan',
        'reports' => 'Laporan',
        'announcements' => 'Pengumuman',
        'activity_logs' => 'Log aktivitas',
        'user_settings' => 'Pengaturan user',
        'bot_settings' => 'Pengaturan bot WA',
    ];

    private const JSON_FLAGS = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE;

    public static function dir(): string
    {
        $dir = storage_path('app/backups');
        if (! is_dir($dir)) {
            mkdir($dir, 0775, true);
        }

        return $dir;
    }

    public static function zipAvailable(): bool
    {
        return class_exists(ZipArchive::class);
    }

    private static function ensureZip(): void
    {
        if (! self::zipAvailable()) {
            throw new RuntimeException('Ekstensi PHP "zip" belum aktif. Aktifkan extension=zip di php.ini lalu restart server.');
        }
    }

    public static function currentCounts(): array
    {
        $out = [];
        foreach (self::TABLES as $table => $label) {
            if (Schema::hasTable($table)) {
                $out[] = ['table' => $table, 'label' => $label, 'rows' => DB::table($table)->count()];
            }
        }

        return $out;
    }

    public static function create(string $createdBy): string
    {
        self::ensureZip();
        set_time_limit(300);

        $tables = array_values(array_filter(array_keys(self::TABLES), fn ($t) => Schema::hasTable($t)));
        $dataPath = tempnam(sys_get_temp_dir(), 'istore-');
        $fh = fopen($dataPath, 'wb');
        fwrite($fh, '{');

        $meta = [];
        foreach ($tables as $i => $table) {
            $columns = Schema::getColumnListing($table);
            $orderBy = in_array('id', $columns, true) ? 'id' : $columns[0];

            fwrite($fh, ($i ? ',' : '').json_encode($table).':[');
            $first = true;
            $count = 0;
            DB::table($table)->orderBy($orderBy)->chunk(500, function ($rows) use ($fh, &$first, &$count) {
                foreach ($rows as $row) {
                    fwrite($fh, ($first ? '' : ',').json_encode($row, self::JSON_FLAGS));
                    $first = false;
                    $count++;
                }
            });
            fwrite($fh, ']');
            $meta[$table] = $count;
        }
        fwrite($fh, '}');
        fclose($fh);

        $manifest = [
            'app' => self::APP,
            'format' => self::FORMAT,
            'created_at' => now()->toIso8601String(),
            'created_by' => $createdBy,
            'tables' => $meta,
            'checksum_sha256' => hash_file('sha256', $dataPath),
        ];

        $zipPath = self::dir().DIRECTORY_SEPARATOR.'itemstore-backup-'.now()->format('Ymd-His').'.zip';
        $zip = new ZipArchive();
        if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            @unlink($dataPath);
            throw new RuntimeException('Gagal membuat file ZIP backup.');
        }
        $zip->addFromString('manifest.json', json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
        $zip->addFile($dataPath, 'data.json');
        $zip->close();
        @unlink($dataPath);

        return $zipPath;
    }

    public static function list(): array
    {
        $files = glob(self::dir().DIRECTORY_SEPARATOR.'itemstore-backup-*.zip') ?: [];
        rsort($files);

        return array_map(function ($path) {
            $info = null;
            try {
                $info = self::inspect($path, false);
            } catch (\Throwable) {
            }

            return [
                'file' => basename($path),
                'size' => filesize($path),
                'dibuat' => date('c', filemtime($path)),
                'oleh' => $info['created_by'] ?? '-',
                'baris' => $info ? array_sum($info['tables']) : null,
            ];
        }, $files);
    }

    public static function resolveStored(string $file): ?string
    {
        if (! preg_match('/^itemstore-backup-[0-9\-]+\.zip$/', $file)) {
            return null;
        }
        $path = self::dir().DIRECTORY_SEPARATOR.$file;

        return is_file($path) ? $path : null;
    }

    /** Baca dan periksa manifest. $verify = cek checksum data.json (lebih lambat). */
    public static function inspect(string $path, bool $verify = true): array
    {
        self::ensureZip();
        $zip = new ZipArchive();
        if ($zip->open($path) !== true) {
            throw new RuntimeException('File bukan ZIP backup yang valid.');
        }
        $manifest = json_decode((string) $zip->getFromName('manifest.json'), true);
        if (! is_array($manifest) || ($manifest['app'] ?? null) !== self::APP) {
            $zip->close();
            throw new RuntimeException('File ini bukan backup Item Store.');
        }
        if ($verify) {
            $data = $zip->getFromName('data.json');
            if ($data === false || hash('sha256', $data) !== ($manifest['checksum_sha256'] ?? '')) {
                $zip->close();
                throw new RuntimeException('Checksum tidak cocok: file backup rusak atau diubah.');
            }
        }
        $zip->close();

        return $manifest;
    }

    /** Ganti seluruh isi tabel dengan isi backup. Dibungkus FK off; gagal di tengah = data bisa tidak utuh. */
    public static function restore(string $path): void
    {
        self::inspect($path, true);
        set_time_limit(300);

        $zip = new ZipArchive();
        $zip->open($path);
        $data = json_decode((string) $zip->getFromName('data.json'), true);
        $zip->close();
        if (! is_array($data)) {
            throw new RuntimeException('Isi data backup tidak terbaca.');
        }

        Schema::disableForeignKeyConstraints();
        try {
            foreach (array_reverse(array_keys(self::TABLES)) as $table) {
                if (Schema::hasTable($table)) {
                    DB::table($table)->truncate();
                }
            }
            foreach (array_keys(self::TABLES) as $table) {
                if (! Schema::hasTable($table) || empty($data[$table])) {
                    continue;
                }
                $cols = array_flip(Schema::getColumnListing($table));
                foreach (array_chunk($data[$table], 200) as $chunk) {
                    DB::table($table)->insert(array_map(fn ($r) => array_intersect_key($r, $cols), $chunk));
                }
            }
        } finally {
            Schema::enableForeignKeyConstraints();
        }
    }
}
