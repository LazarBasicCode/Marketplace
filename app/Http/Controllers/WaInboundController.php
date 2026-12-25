<?php

namespace App\Http\Controllers;

use App\Bot\Bot;
use App\Models\BotSetting;
use App\Support\WaSender;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

// Perintah chat dari wa-service. Nomor pengirim dipastikan WhatsApp, bukan diketik user.
class WaInboundController extends Controller
{
    public function __invoke(Request $request)
    {
        $token = (string) config('services.wa.token');
        abort_unless($token !== '' && hash_equals($token, (string) $request->header('x-token')), 401);

        $bot = BotSetting::current();
        if ($request->input('type') === 'call') {
            return response()->json(['reject' => $bot->tolak_telepon, 'text' => 'Maaf, nomor ini tidak menerima telepon. Ketik .menu']);
        }

        $number = WaSender::normalize($request->input('number'));
        $raw = trim((string) $request->input('text'));
        [$command, $args] = array_pad(preg_split('/\s+/', $raw, 2), 2, '');
        if (! $bot->balas_perintah || ! $number || ! str_starts_with($command, '.')) {
            return response()->json([]);
        }

        $owner = WaSender::normalize($bot->nomor_dev);
        $isDev = $number === $owner;
        $name = strtolower(substr($command, 1));
        $plugins = array_filter(Bot::plugins(), fn ($p) => $isDev || ! $p['admin']);

        if ($name === 'menu') {
            $result = $this->menu($plugins);
        } elseif (isset($plugins[$name])) {
            $result = $plugins[$name]['run'](trim($args), ['number' => $number, 'owner' => $owner, 'isDev' => $isDev]);
        } else {
            return response()->json([]);
        }

        $reply = is_array($result) ? $result : ['text' => $result];
        $reply += ['name' => $bot->nama_bot, 'footer' => $bot->footer, 'url' => config('app.url'), 'sections' => $this->sections($plugins)];
        $disk = Storage::disk('public');
        if ($bot->kirim_gambar && $bot->gambar && $disk->exists($bot->gambar)) {
            $reply['image'] = base64_encode($disk->get($bot->gambar));
        }

        return response()->json($reply);
    }

    // Menu dan tombol dibuat otomatis dari daftar plugin.
    private function menu(array $plugins): string
    {
        $blocks = [];
        foreach (['Menu' => false, 'Admin' => true] as $title => $admin) {
            $lines = [];
            foreach ($plugins as $name => $p) {
                if ($p['admin'] === $admin) {
                    $lines[] = rtrim("┃ .{$name} ".($p['format'] ?? ''))." — {$p['info']}";
                }
            }
            if ($lines) {
                $blocks[] = "╭┈┈⬡「 *{$title}* 」\n".implode("\n", $lines)."\n╰┈┈⬡";
            }
        }

        return implode("\n\n", $blocks);
    }

    // Daftar pilihan hanya berisi perintah yang tidak butuh ketikan tambahan.
    private function sections(array $plugins): array
    {
        $sections = [];
        foreach (['MENU' => false, 'ADMIN' => true] as $title => $admin) {
            $rows = [];
            foreach ($plugins as $name => $p) {
                if ($p['admin'] === $admin && ! isset($p['format'])) {
                    $rows[] = ['title' => ucfirst($name), 'description' => $p['info'], 'id' => ".{$name}"];
                }
            }
            if ($rows) {
                $sections[] = ['title' => $title, 'rows' => $rows];
            }
        }

        return $sections;
    }
}
