<?php

namespace App\Http\Controllers;

use App\Models\StoreSetting;
use App\Support\Audit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class StoreSettingController extends Controller
{
    public function edit()
    {
        $s = StoreSetting::current();

        return Inertia::render('Store/Edit', [
            'store' => [
                'nama_toko' => $s->nama_toko, 'deskripsi' => $s->deskripsi, 'is_open' => $s->is_open,
                'jam_operasional' => $s->jam_operasional, 'catatan_otomatis' => $s->catatan_otomatis,
                'kontak_wa' => $s->kontak_wa, 'kontak_discord' => $s->kontak_discord,
                'qris_url' => $s->qris_image ? Storage::url($s->qris_image) : null, 'nama_qris' => $s->nama_qris,
            ],
        ]);
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'nama_toko' => ['required', 'string', 'max:80'],
            'deskripsi' => ['nullable', 'string', 'max:1000'],
            'is_open' => ['boolean'],
            'jam_operasional' => ['nullable', 'string', 'max:80'],
            'catatan_otomatis' => ['nullable', 'string', 'max:500'],
            'kontak_wa' => ['nullable', 'string', 'max:30'],
            'kontak_discord' => ['nullable', 'string', 'max:80'],
            'nama_qris' => ['nullable', 'string', 'max:80'],
            'qris' => ['nullable', 'image', 'max:3072'],
        ]);

        $s = StoreSetting::current();
        if ($request->hasFile('qris')) {
            if ($s->qris_image) {
                Storage::disk('public')->delete($s->qris_image);
            }
            $data['qris_image'] = $request->file('qris')->store('qris', 'public');
        }
        unset($data['qris']);
        $s->update($data);
        Cache::forget('store.maintenance');
        Audit::log($request->user(), 'toko.ubah');

        return back()->with('status', 'Pengaturan toko disimpan.');
    }
}
