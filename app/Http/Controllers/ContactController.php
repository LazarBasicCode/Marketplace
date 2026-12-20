<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Report;
use App\Models\StoreSetting;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ContactController extends Controller
{
    public function index(Request $request)
    {
        $s = StoreSetting::current();
        $user = $request->user();

        return Inertia::render('Contact/Index', [
            'kontak' => ['wa' => $s->kontak_wa, 'discord' => $s->kontak_discord],
            'orders' => $user && ! $user->isDev()
                ? Order::where('pembeli_id', $user->id)->latest()->limit(30)->get(['id', 'kode_pesanan'])
                : [],
        ]);
    }

    public function report(Request $request)
    {
        $data = $request->validate([
            'subjek' => ['required', 'string', 'max:120'],
            'deskripsi' => ['required', 'string', 'max:2000'],
            'order_id' => ['nullable', 'exists:orders,id'],
        ]);
        if (! empty($data['order_id'])) {
            abort_unless(Order::whereKey($data['order_id'])->where('pembeli_id', $request->user()->id)->exists(), 403);
        }
        Report::create($data + ['pelapor_id' => $request->user()->id]);

        return back()->with('status', 'Laporan terkirim. Dev akan menindaklanjuti.');
    }
}
