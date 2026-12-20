<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Models\Item;
use App\Models\Order;
use App\Models\Payment;
use App\Models\StoreSetting;
use App\Support\Audit;
use App\Support\Media;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class OrderController extends Controller
{
    private const ACTIVE = ['menunggu_pembayaran', 'menunggu_konfirmasi'];

    // Pembeli: pesanan miliknya. Dev (satu-satunya penjual): semua pesanan toko.
    public function index(Request $request)
    {
        $user = $request->user();
        $asDev = $user->isDev();
        $store = StoreSetting::current();

        $orders = Order::query()
            ->with(['items', 'pembeli:id,nama,username', 'payments'])
            ->when(! $asDev, fn ($q) => $q->where('pembeli_id', $user->id))
            // Pesanan baru masuk daftar setelah bukti bayar dikirim lewat modal pembayaran.
            ->where('status', '!=', 'menunggu_pembayaran')
            ->latest()->limit(100)->get()
            ->map(function (Order $o) use ($asDev) {
                $reveal = $asDev || in_array($o->status, ['dikirim', 'selesai'], true);

                return [
                    'id' => $o->id,
                    'kode' => $o->kode_pesanan,
                    'status' => $o->status,
                    'pembeli' => $o->pembeli?->username,
                    'ringkasan' => $o->items->first()?->nama_item.($o->items->count() > 1 ? ' +'.($o->items->count() - 1).' lainnya' : ''),
                    'subtotal' => $o->subtotal,
                    'kode_unik' => $o->kode_unik,
                    'total' => $o->total,
                    'batas_bayar' => $o->batas_bayar?->toIso8601String(),
                    'dibuat' => $o->created_at->toIso8601String(),
                    'upload_sisa' => max(0, 3 - $o->jumlah_upload_bukti),
                    'alasan_tolak' => $o->status === 'ditolak' ? $o->payments->where('status', 'ditolak')->last()?->catatan : null,
                    'bukti' => $o->payments->map(fn ($p) => ['id' => $p->id, 'status' => $p->status])->values(),
                    'items' => $o->items->map(fn ($i) => [
                        'id' => $i->id,
                        'nama' => $i->nama_item,
                        'harga' => $i->harga_satuan,
                        'jumlah' => $i->jumlah,
                        'catatan_pembeli' => $i->catatan_pembeli,
                        'catatan_dev' => $reveal ? $i->catatan_dev : null,
                    ]),
                ];
            });

        return Inertia::render('Orders/Index', [
            'orders' => $orders,
            'asDev' => $asDev,
            'qris' => Media::url($store->qris_image),
        ]);
    }

    // Checkout: satu pesanan per checkout (penjualnya hanya Dev).
    public function store(Request $request)
    {
        abort_if($request->user()->isDev(), 403);
        $data = $request->validate([
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.item_id' => ['required', 'exists:items,id'],
            'items.*.jumlah' => ['required', 'integer', 'min:1', 'max:99'],
            'items.*.catatan' => ['nullable', 'string', 'max:255'],
        ]);

        $store = StoreSetting::current();
        if (! $store->is_open) {
            return back()->with('error', 'Toko sedang tutup.');
        }

        self::expireFor($request->user()->id);
        if (self::pendingFor($request->user()->id)) {
            return back()->with('error', 'Selesaikan atau batalkan pembayaran yang sedang berjalan dulu.');
        }

        $order = DB::transaction(function () use ($data, $request, $store) {
            $lines = collect($data['items']);
            $items = Item::whereIn('id', $lines->pluck('item_id'))->where('status', 'aktif')->lockForUpdate()->get()->keyBy('id');

            $subtotal = 0;
            foreach ($lines as $l) {
                $item = $items->get($l['item_id']);
                if (! $item) {
                    throw ValidationException::withMessages(['items' => 'Ada item yang sudah tidak tersedia.']);
                }
                if ($item->stok < $l['jumlah']) {
                    throw ValidationException::withMessages(['items' => "Stok {$item->nama} tidak cukup (sisa {$item->stok})."]);
                }
                if ($item->wajib_diisi && blank($l['catatan'] ?? null)) {
                    throw ValidationException::withMessages(['items' => "Isi {$item->label_data_pembeli} untuk {$item->nama}."]);
                }
                $subtotal += $item->harga * $l['jumlah'];
            }

            // Kode unik 1-999, tidak boleh sama dengan pesanan aktif lain.
            $used = Order::whereIn('status', self::ACTIVE)->pluck('kode_unik')->all();
            $free = array_values(array_diff(range(1, 999), $used));
            if (! $free) {
                throw ValidationException::withMessages(['items' => 'Terlalu banyak pesanan aktif, coba lagi nanti.']);
            }
            $unik = $free[array_rand($free)];

            $order = Order::create([
                'kode_pesanan' => 'INV-'.now()->format('ymd').'-'.strtoupper(Str::random(5)),
                'pembeli_id' => $request->user()->id,
                'subtotal' => $subtotal,
                'kode_unik' => $unik,
                'total' => $subtotal + $unik,
                'qris_snapshot' => $store->qris_image ?? '',
                'status' => 'menunggu_pembayaran',
                'batas_bayar' => now()->addHour(),
            ]);

            foreach ($lines as $l) {
                $item = $items->get($l['item_id']);
                $order->items()->create([
                    'item_id' => $item->id,
                    'nama_item' => $item->nama,
                    'harga_satuan' => $item->harga,
                    'jumlah' => $l['jumlah'],
                    'subtotal' => $item->harga * $l['jumlah'],
                    'catatan_pembeli' => $l['catatan'] ?? null,
                ]);
                $item->decrement('stok', $l['jumlah']);
            }
            Cart::where('user_id', $request->user()->id)->whereIn('item_id', $lines->pluck('item_id'))->delete();

            return $order;
        });

        // Modal pembayaran (QRIS + batas waktu + kirim bukti) terbuka lewat props `checkout`.
        // Pesanan belum tampil di daftar Pesanan sampai bukti bayar dikirim.
        return back();
    }

    // Pesanan milik pembeli yang masih menunggu bukti bayar pertama (belum tampil di daftar Pesanan).
    public static function pendingFor(int $userId): ?Order
    {
        return Order::with('items')->where('pembeli_id', $userId)
            ->where('status', 'menunggu_pembayaran')->where('jumlah_upload_bukti', 0)
            ->where('batas_bayar', '>', now())->latest()->first();
    }

    // Batalkan pesanan milik pembeli yang lewat batas bayar tanpa bukti, dan kembalikan stoknya.
    public static function expireFor(int $userId): void
    {
        Order::with('items')->where('pembeli_id', $userId)->where('status', 'menunggu_pembayaran')
            ->where('jumlah_upload_bukti', 0)->where('batas_bayar', '<=', now())->get()
            ->each(fn (Order $o) => self::cancelAndRestock($o));
    }

    public static function checkoutPayload(Order $o): array
    {
        return [
            'id' => $o->id,
            'kode' => $o->kode_pesanan,
            'subtotal' => $o->subtotal,
            'kode_unik' => $o->kode_unik,
            'total' => $o->total,
            'batas_bayar' => $o->batas_bayar?->toIso8601String(),
            'upload_sisa' => max(0, 3 - $o->jumlah_upload_bukti),
            'qris' => Media::url(StoreSetting::current()->qris_image),
            'nama_qris' => StoreSetting::current()->nama_qris,
            'items' => $o->items->map(fn ($i) => ['id' => $i->id, 'nama' => $i->nama_item, 'jumlah' => $i->jumlah, 'harga' => $i->harga_satuan])->values(),
        ];
    }

    public function bukti(Request $request, Order $order)
    {
        abort_unless($order->pembeli_id === $request->user()->id, 403);
        $request->validate(['bukti' => ['required', 'image', 'max:3072']]);

        $first = $order->status === 'menunggu_pembayaran';
        if ($first && (int) $order->jumlah_upload_bukti === 0 && $order->batas_bayar?->isPast()) {
            self::cancelAndRestock($order);

            return back()->with('error', 'Waktu pembayaran habis, pesanan dibatalkan.');
        }
        if (! in_array($order->status, ['menunggu_pembayaran', 'ditolak'], true)) {
            return back()->with('error', 'Pesanan ini tidak bisa menerima bukti bayar.');
        }
        if ($order->jumlah_upload_bukti >= 3) {
            return back()->with('error', 'Upload dikunci (maksimal 3 kali). Hubungi Dev lewat Contact Dev.');
        }

        $path = $request->file('bukti')->store('bukti', 'local');
        Payment::create(['order_id' => $order->id, 'bukti_bayar' => $path]);
        $order->update(['status' => 'menunggu_konfirmasi', 'jumlah_upload_bukti' => $order->jumlah_upload_bukti + 1]);

        $msg = 'Bukti bayar terkirim. Menunggu konfirmasi Dev.';

        // Bukti pertama dari modal pembayaran: pesanan baru sekarang masuk ke halaman Pesanan.
        return $first ? redirect()->route('orders.index')->with('status', $msg) : back()->with('status', $msg);
    }

    // Bukti bayar hanya untuk pembeli pemilik pesanan dan Dev.
    public function buktiShow(Request $request, Order $order, Payment $payment)
    {
        abort_unless($request->user()->isDev() || $order->pembeli_id === $request->user()->id, 403);
        abort_unless($payment->order_id === $order->id, 404);
        abort_unless(Storage::disk('local')->exists($payment->bukti_bayar), 404);

        return response()->file(Storage::disk('local')->path($payment->bukti_bayar));
    }

    public function cancel(Request $request, Order $order)
    {
        abort_unless($order->pembeli_id === $request->user()->id, 403);
        if (! in_array($order->status, ['menunggu_pembayaran', 'ditolak'], true)) {
            return back()->with('error', 'Pesanan ini tidak bisa dibatalkan lagi.');
        }
        self::cancelAndRestock($order);

        return back()->with('status', 'Pesanan dibatalkan.');
    }

    public function selesai(Request $request, Order $order)
    {
        abort_unless($order->pembeli_id === $request->user()->id, 403);
        if ($order->status !== 'dikirim') {
            return back()->with('error', 'Pesanan belum dikirim.');
        }
        $order->update(['status' => 'selesai']);

        return back()->with('status', 'Terima kasih! Pesanan selesai.');
    }

    // ---- Aksi Dev ----

    public function terima(Request $request, Order $order)
    {
        if ($order->status !== 'menunggu_konfirmasi') {
            return back()->with('error', 'Pesanan tidak sedang menunggu konfirmasi.');
        }
        DB::transaction(function () use ($order, $request) {
            $order->payments()->where('status', 'menunggu')->update([
                'status' => 'diterima', 'dikonfirmasi_oleh' => $request->user()->id, 'dikonfirmasi_pada' => now(),
            ]);
            $order->update(['status' => 'diproses']);
        });
        Audit::log($request->user(), 'pesanan.terima', $order->kode_pesanan);

        return back()->with('status', 'Pembayaran diterima. Pesanan diproses.');
    }

    public function tolak(Request $request, Order $order)
    {
        $data = $request->validate(['alasan' => ['required', 'string', 'max:255']]);
        if ($order->status !== 'menunggu_konfirmasi') {
            return back()->with('error', 'Pesanan tidak sedang menunggu konfirmasi.');
        }
        DB::transaction(function () use ($order, $request, $data) {
            $order->payments()->where('status', 'menunggu')->update([
                'status' => 'ditolak', 'catatan' => $data['alasan'],
                'dikonfirmasi_oleh' => $request->user()->id, 'dikonfirmasi_pada' => now(),
            ]);
            $order->update(['status' => 'ditolak']);
        });
        Audit::log($request->user(), 'pesanan.tolak', $order->kode_pesanan.': '.$data['alasan']);

        return back()->with('status', 'Pembayaran ditolak. Pembeli bisa upload ulang.');
    }

    public function kirim(Request $request, Order $order)
    {
        $data = $request->validate([
            'catatan' => ['required', 'array'],
            'catatan.*' => ['required', 'string', 'max:2000'],
        ], ['catatan.*.required' => 'Isi kode/link/bukti kirim untuk setiap item.']);

        if ($order->status !== 'diproses') {
            return back()->with('error', 'Pesanan belum diproses.');
        }
        DB::transaction(function () use ($order, $data) {
            foreach ($order->items as $i) {
                $i->update(['catatan_dev' => $data['catatan'][$i->id] ?? null]);
            }
            $order->update(['status' => 'dikirim', 'dikirim_pada' => now(), 'selesai_otomatis_pada' => now()->addHours(48)]);
        });
        Audit::log($request->user(), 'pesanan.kirim', $order->kode_pesanan);

        return back()->with('status', 'Pesanan ditandai dikirim.');
    }

    public static function cancelAndRestock(Order $order): void
    {
        DB::transaction(function () use ($order) {
            foreach ($order->items as $i) {
                if ($i->item_id) {
                    Item::whereKey($i->item_id)->increment('stok', $i->jumlah);
                }
            }
            $order->update(['status' => 'dibatalkan']);
        });
    }
}
