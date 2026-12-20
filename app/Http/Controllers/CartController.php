<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Models\Item;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CartController extends Controller
{
    public function index(Request $request)
    {
        $lines = Cart::with('item.category:id,nama')
            ->where('user_id', $request->user()->id)
            ->latest()->get()
            ->filter(fn (Cart $c) => $c->item)
            ->map(fn (Cart $c) => [
                'id' => $c->id,
                'item_id' => $c->item_id,
                'nama' => $c->item->nama,
                'kategori' => $c->item->category?->nama,
                'harga' => $c->item->harga,
                'stok' => $c->item->stok,
                'aktif' => $c->item->status === 'aktif',
                'jumlah' => $c->jumlah,
                'label' => $c->item->label_data_pembeli,
                'wajib' => (bool) $c->item->wajib_diisi,
            ])->values();

        return Inertia::render('Cart/Index', ['lines' => $lines]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'item_id' => ['required', 'exists:items,id'],
            'jumlah' => ['required', 'integer', 'min:1', 'max:99'],
        ]);
        abort_if($request->user()->isDev(), 403);

        $item = Item::where('status', 'aktif')->findOrFail($data['item_id']);
        if ($item->stok < 1) {
            return back()->with('error', 'Stok item ini habis.');
        }

        $cart = Cart::firstOrNew(['user_id' => $request->user()->id, 'item_id' => $item->id]);
        $cart->jumlah = min(($cart->jumlah ?? 0) + $data['jumlah'], $item->stok);
        $cart->save();

        return back()->with('status', 'Ditambahkan ke keranjang.');
    }

    public function update(Request $request, Cart $cart)
    {
        abort_unless($cart->user_id === $request->user()->id, 403);
        $data = $request->validate(['jumlah' => ['required', 'integer', 'min:1', 'max:99']]);
        $cart->update(['jumlah' => min($data['jumlah'], max($cart->item->stok, 1))]);

        return back();
    }

    public function destroy(Request $request, Cart $cart)
    {
        abort_unless($cart->user_id === $request->user()->id, 403);
        $cart->delete();

        return back();
    }
}
