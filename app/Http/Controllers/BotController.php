<?php

namespace App\Http\Controllers;

use App\Models\BotSetting;
use App\Support\Audit;
use App\Support\WaSender;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class BotController extends Controller
{
    public function index()
    {
        return Inertia::render('Dev/Sender');
    }

    public function status()
    {
        return response()->json(WaSender::call('get', '/status'));
    }

    public function pair(Request $request)
    {
        $data = $request->validate(['number' => ['required', 'string', 'max:20']]);
        $number = WaSender::normalize($data['number']);
        abort_unless($number, 422, 'Nomor tidak valid.');
        Audit::log($request->user(), 'sender.pairing');

        return response()->json(WaSender::call('post', '/pair', ['number' => $number]));
    }

    public function logout(Request $request)
    {
        $result = WaSender::call('post', '/logout');
        Audit::log($request->user(), 'sender.putus');

        return $result['ok'] ? back()->with('status', 'Sender diputus.') : back()->with('error', $result['error'] ?? 'Gagal memutus sender.');
    }

    public function test(Request $request)
    {
        $data = $request->validate(['number' => ['required', 'string', 'max:20'], 'text' => ['required', 'string', 'max:1000']]);
        $number = WaSender::normalize($data['number']);
        if (! $number) {
            return back()->with('error', 'Nomor tidak valid.');
        }
        $result = WaSender::send($number, $data['text']);

        return $result['ok'] ? back()->with('status', 'Pesan tes terkirim.') : back()->with('error', $result['error'] ?? 'Gagal mengirim.');
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'nama_bot' => ['required', 'string', 'max:60'],
            'footer' => ['nullable', 'string', 'max:120'],
            'nomor_dev' => ['nullable', 'string', 'max:20'],
            'notif_aktif' => ['required', 'boolean'],
            'kirim_gambar' => ['required', 'boolean'],
            'kirim_audio' => ['required', 'boolean'],
            'balas_perintah' => ['sometimes', 'boolean'],
            'tolak_telepon' => ['sometimes', 'boolean'],
            'templates' => ['array:'.implode(',', array_keys(BotSetting::TEMPLATES))],
            'templates.*' => ['nullable', 'string', 'max:1000'],
            'gambar' => ['nullable', 'image', 'mimes:jpg,jpeg,png', 'max:5120'],
            'audio' => ['nullable', 'file', 'mimes:mp3,mpga,m4a,ogg', 'max:5120'],
            'hapus_gambar' => ['boolean'],
            'hapus_audio' => ['boolean'],
        ]);

        $bot = BotSetting::current();
        $disk = Storage::disk('public');
        $values = collect($data)->except(['gambar', 'audio', 'hapus_gambar', 'hapus_audio'])->all();
        foreach (['gambar', 'audio'] as $field) {
            if ($request->hasFile($field) || ! empty($data["hapus_{$field}"])) {
                if ($bot->$field) {
                    $disk->delete($bot->$field);
                }
                $values[$field] = $request->hasFile($field) ? $request->file($field)->store('bot', 'public') : null;
            }
        }
        $bot->update($values);
        Audit::log($request->user(), 'bot.ubah');

        return back()->with('status', 'Pengaturan bot disimpan.');
    }
}
