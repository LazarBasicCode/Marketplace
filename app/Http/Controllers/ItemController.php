<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Item;
use App\Support\Audit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

// Semua rute di sini khusus Dev (middleware role:dev).
class ItemController extends Controller
{
    public function index()
    {
        $items = Item::with('category:id,nama')->withCount('orderItems as terjual')->latest()->get()
            ->map(fn (Item $i) => [
                'id' => $i->id, 'nama' => $i->nama, 'deskripsi' => $i->deskripsi, 'harga' => $i->harga, 'stok' => $i->stok,
                'terjual' => $i->terjual, 'status' => $i->status, 'category_id' => $i->category_id,
                'kategori' => $i->category?->nama, 'label_data_pembeli' => $i->label_data_pembeli,
                'wajib_diisi' => (bool) $i->wajib_diisi,
            ]);

        return Inertia::render('Products/Index', [
            'items' => $items,
            'categories' => Category::orderBy('nama')->get(['id', 'nama']),
        ]);
    }

    private function rules(): array
    {
        return [
            'nama' => ['required', 'string', 'max:120'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'harga' => ['required', 'integer', 'min:0', 'max:100000000'],
            'stok' => ['required', 'integer', 'min:0', 'max:100000'],
            'deskripsi' => ['nullable', 'string', 'max:2000'],
            'label_data_pembeli' => ['nullable', 'string', 'max:120'],
            'wajib_diisi' => ['boolean'],
            'status' => ['required', 'in:aktif,disembunyikan'],
            'foto' => ['nullable', 'image', 'max:2048'],
        ];
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules());
        if ($request->hasFile('foto')) {
            $data['foto'] = $request->file('foto')->store('items', 'public');
        }
        $item = Item::create($data);
        Audit::log($request->user(), 'item.tambah', $item->nama);

        return back()->with('status', 'Item ditambahkan.');
    }

    // Dikirim lewat POST + _method=PUT karena ada upload foto.
    public function update(Request $request, Item $item)
    {
        $data = $request->validate($this->rules());
        if ($request->hasFile('foto')) {
            if ($item->foto) {
                Storage::disk('public')->delete($item->foto);
            }
            $data['foto'] = $request->file('foto')->store('items', 'public');
        } else {
            unset($data['foto']);
        }
        $item->update($data);
        Audit::log($request->user(), 'item.ubah', $item->nama);

        return back()->with('status', 'Item diperbarui.');
    }

    public function toggle(Request $request, Item $item)
    {
        $item->update(['status' => $item->status === 'aktif' ? 'disembunyikan' : 'aktif']);
        Audit::log($request->user(), 'item.'.$item->status, $item->nama);

        return back();
    }

    public function destroy(Request $request, Item $item)
    {
        Audit::log($request->user(), 'item.hapus', $item->nama);
        $item->delete(); // soft delete: riwayat pesanan tetap aman

        return back()->with('status', 'Item dihapus.');
    }
}
