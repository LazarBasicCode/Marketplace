<?php

namespace App\Http\Controllers;

use App\Models\Announcement;
use App\Models\BotSetting;
use App\Models\StoreSetting;
use App\Models\UserSetting;
use App\Support\Audit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;

class SettingsController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $dev = $user->isDev();
        $ann = $dev ? Announcement::latest()->first() : null;

        return Inertia::render('Settings/Index', [
            'account' => $user->only(['nama', 'username', 'email', 'no_wa', 'ig', 'tiktok', 'discord']),
            'devTools' => $dev ? [
                'maintenance' => (bool) StoreSetting::current()->mode_perbaikan,
                'background' => [
                    'image' => \App\Support\Media::url(StoreSetting::current()->bg_image),
                    'lagu' => \App\Support\Media::url(StoreSetting::current()->bg_lagu),
                    'lagu_nama' => StoreSetting::current()->bg_lagu_nama,
                    'beat' => (bool) StoreSetting::current()->bg_beat,
                    'beat_warna' => StoreSetting::current()->bg_beat_warna,
                ],
                'announcement' => ['judul' => $ann?->judul ?? '', 'isi' => $ann?->isi ?? '', 'aktif' => $ann?->is_active ?? true],
            ] : null,
            'bot' => $dev ? self::botProps() : null,
            'sessions' => DB::table('sessions')->where('user_id', $user->id)->count(),
        ]);
    }

    private static function botProps(): array
    {
        $bot = BotSetting::current();

        return [
            ...$bot->only(['nama_bot', 'footer', 'nomor_dev', 'notif_aktif', 'kirim_gambar', 'kirim_audio', 'balas_perintah', 'tolak_telepon']),
            'gambar' => \App\Support\Media::url($bot->gambar),
            'audio' => \App\Support\Media::url($bot->audio),
            'templates' => collect(BotSetting::TEMPLATES)->map(fn ($v, $k) => $bot->template($k))->all(),
        ];
    }

    public function profile(Request $request)
    {
        $user = $request->user();
        $data = $request->validate([
            'nama' => ['required', 'string', 'max:100'],
            'username' => ['required', 'string', 'max:30', 'alpha_dash', Rule::unique('users', 'username')->ignore($user->id)],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'no_wa' => ['nullable', 'string', 'max:20'],
            'ig' => ['nullable', 'string', 'max:50'],
            'tiktok' => ['nullable', 'string', 'max:50'],
            'discord' => ['nullable', 'string', 'max:50'],
        ]);
        if ($data['email'] !== $user->email) {
            $data['email_verified_at'] = null;
        }
        $user->forceFill($data)->save();

        return back()->with('status', 'Profil disimpan.');
    }

    public function password(Request $request)
    {
        $data = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', Password::defaults(), 'confirmed'],
        ]);
        $request->user()->forceFill(['password' => Hash::make($data['password'])])->save();

        return back()->with('status', 'Password diganti.');
    }

    public function prefs(Request $request)
    {
        $data = $request->validate([
            'theme_mode' => ['sometimes', 'in:system,light,dark'],
            'accent_color' => ['sometimes', 'in:blue,purple,green,red,pink,orange'],
            'font_size' => ['sometimes', 'in:small,normal,large'],
            'product_layout' => ['sometimes', 'in:grid,list'],
            'button_style' => ['sometimes', 'in:rounded,square'],
            'animations_enabled' => ['sometimes', 'boolean'],
            'notif_pesanan' => ['sometimes', 'boolean'],
            'notif_pembayaran' => ['sometimes', 'boolean'],
            'notif_promo' => ['sometimes', 'boolean'],
        ]);
        UserSetting::forUser($request->user())->update($data);

        return back();
    }

    // Keluar dari semua perangkat lain: hapus sesi lain milik user (session driver "database").
    public function sessions(Request $request)
    {
        $request->validate(['current_password' => ['required', 'current_password']]);
        DB::table('sessions')->where('user_id', $request->user()->id)->where('id', '!=', $request->session()->getId())->delete();

        return back()->with('status', 'Perangkat lain sudah dikeluarkan.');
    }

    // Khusus Dev: pengumuman dan mode perbaikan.
    public function website(Request $request)
    {
        $data = $request->validate([
            'maintenance' => ['boolean'],
            'judul' => ['nullable', 'string', 'max:120'],
            'isi' => ['nullable', 'string', 'max:1000'],
            'aktif' => ['boolean'],
            'background' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            // Maks 5 menit: dicek di browser saat memilih berkas; di server dibatasi ukuran 12 MB (~5 menit pada 320 kbps).
            'lagu' => ['nullable', 'file', 'mimes:mp3,wav,ogg,m4a,aac,mpga', 'max:12288'],
            'hapus_background' => ['boolean'],
            'hapus_lagu' => ['boolean'],
            'bg_beat' => ['boolean'],
            'beat_warna' => ['nullable', 'regex:/^#[0-9a-fA-F]{6}$/'],
        ]);

        $s = StoreSetting::current();
        $disk = Storage::disk('public');
        $bg = ['mode_perbaikan' => $data['maintenance'] ?? false, 'bg_beat' => $data['bg_beat'] ?? true, 'bg_beat_warna' => filled($data['beat_warna'] ?? null) ? strtolower($data['beat_warna']) : null];
        if ($request->hasFile('background') || ! empty($data['hapus_background'])) {
            if ($s->bg_image) {
                $disk->delete($s->bg_image);
            }
            $bg['bg_image'] = $request->hasFile('background') ? $request->file('background')->store('bg', 'public') : null;
        }
        if ($request->hasFile('lagu') || ! empty($data['hapus_lagu'])) {
            if ($s->bg_lagu) {
                $disk->delete($s->bg_lagu);
            }
            $file = $request->file('lagu');
            $bg['bg_lagu'] = $file?->store('musik', 'public');
            $bg['bg_lagu_nama'] = $file ? Str::limit($file->getClientOriginalName(), 80, '') : null;
        }
        $s->update($bg);
        Cache::forget('store.maintenance');

        if (filled($data['judul'] ?? null) && filled($data['isi'] ?? null)) {
            $ann = Announcement::latest()->first() ?? new Announcement();
            $ann->fill(['judul' => $data['judul'], 'isi' => $data['isi'], 'is_active' => $data['aktif'] ?? true, 'target_role' => 'semua'])->save();
        } elseif ($ann = Announcement::latest()->first()) {
            $ann->update(['is_active' => false]);
        }
        Audit::log($request->user(), 'website.ubah');

        return back()->with('status', 'Pengaturan website disimpan.');
    }
}
