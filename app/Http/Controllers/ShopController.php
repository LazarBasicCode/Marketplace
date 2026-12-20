<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Item;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class ShopController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->only(['q', 'kategori', 'urut']);

        $items = Item::query()
            ->with('category:id,nama')
            ->withCount('orderItems as terjual')
            ->where('status', 'aktif')
            ->when($filters['q'] ?? null, fn ($q, $s) => $q->where('nama', 'like', "%{$s}%"))
            ->when($filters['kategori'] ?? null, fn ($q, $c) => $q->where('category_id', $c))
            ->when(
                $filters['urut'] ?? 'baru',
                fn ($q, $u) => match ($u) {
                    'termurah' => $q->orderBy('harga'),
                    'terlaris' => $q->orderByDesc('terjual'),
                    default => $q->latest(),
                }
            )
            ->paginate(12)
            ->withQueryString()
            ->through(fn (Item $i) => [
                'id' => $i->id,
                'nama' => $i->nama,
                'deskripsi' => $i->deskripsi,
                'harga' => $i->harga,
                'stok' => $i->stok,
                'terjual' => $i->terjual,
                'foto_url' => $i->foto ? Storage::url($i->foto) : null,
                'kategori' => $i->category?->nama,
                'label_data_pembeli' => $i->label_data_pembeli,
            'wajib_diisi' => (bool) $i->wajib_diisi,
            ]);

        return Inertia::render('Shop/Index', [
            'items' => $items,
            'categories' => Category::orderBy('nama')->get(['id', 'nama']),
            'filters' => $filters,
            'canManage' => (bool) $request->user()?->isDev(),
        ]);
    }
}
