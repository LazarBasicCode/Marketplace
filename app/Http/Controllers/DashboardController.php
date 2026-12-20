<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\Announcement;
use App\Models\Item;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Report;
use App\Models\StoreSetting;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DashboardController extends Controller
{
    private const PAID = ['diproses', 'dikirim', 'selesai'];

    // Halaman awal: bisa dibuka tamu (belum login).
    public function index(Request $request)
    {
        $user = $request->user();

        $items = fn () => Item::query()
            ->with('category:id,nama')
            ->withCount('orderItems as terjual')
            ->where('status', 'aktif')
            ->limit(4);
        $map = fn (Item $i) => [
            'id' => $i->id, 'nama' => $i->nama, 'deskripsi' => $i->deskripsi, 'harga' => $i->harga,
            'stok' => $i->stok, 'terjual' => $i->terjual, 'kategori' => $i->category?->nama,
            'label_data_pembeli' => $i->label_data_pembeli,
            'wajib_diisi' => (bool) $i->wajib_diisi,
        ];

        $stats = [];
        if ($user && ! $user->isDev()) {
            $own = Order::where('pembeli_id', $user->id);
            $stats = [
                ['Belum dibayar', (clone $own)->where('status', 'menunggu_pembayaran')->count(), 'warning', 'wallet'],
                ['Menunggu konfirmasi', (clone $own)->where('status', 'menunggu_konfirmasi')->count(), 'info', 'clock'],
                ['Diproses / dikirim', (clone $own)->whereIn('status', ['diproses', 'dikirim'])->count(), 'primary', 'truck'],
                ['Selesai', (clone $own)->where('status', 'selesai')->count(), 'success', 'check'],
            ];
        }

        $toko = StoreSetting::current();
        $pengumuman = Announcement::where('is_active', true)->latest()->first(['judul', 'isi']);

        return Inertia::render('Dashboard', [
            'stats' => $stats,
            'baru' => $items()->latest()->get()->map($map),
            'terlaris' => $items()->orderByDesc('terjual')->get()->map($map),
            'toko' => [
                'nama' => $toko->nama_toko, 'buka' => $toko->is_open,
                'jam' => $toko->jam_operasional, 'catatan' => $toko->catatan_otomatis,
            ],
            'pengumuman' => $pengumuman,
            'dev' => $user?->isDev() ? $this->devData() : null,
        ]);
    }

    private function devData(): array
    {
        $paid = fn () => Order::whereIn('status', self::PAID);
        $today = now()->startOfDay();

        // Total uang masuk (pesanan yang pembayarannya sudah diterima).
        $revenue = [
            ['Pendapatan hari ini', (int) $paid()->where('created_at', '>=', $today)->sum('total')],
            ['Minggu ini', (int) $paid()->where('created_at', '>=', now()->startOfWeek())->sum('total')],
            ['Bulan ini', (int) $paid()->where('created_at', '>=', now()->startOfMonth())->sum('total')],
            ['Total', (int) $paid()->sum('total')],
        ];

        $daily = fn (int $days) => $this->series($days, 'day');
        $series = ['7' => $daily(7), '30' => $daily(30), '365' => $this->series(12, 'month')];

        $ops = [
            ['Perlu dikonfirmasi', Order::where('status', 'menunggu_konfirmasi')->count(), 'info', 'clock'],
            ['Perlu dikirim', Order::where('status', 'diproses')->count(), 'primary', 'truck'],
            ['Stok menipis', Item::where('status', 'aktif')->where('stok', '>', 0)->where('stok', '<=', 5)->count(), 'warning', 'alert'],
            ['Stok habis', Item::where('status', 'aktif')->where('stok', 0)->count(), 'danger', 'package'],
        ];

        $users = [
            'total' => User::count(),
            'pembeli' => User::where('role', 'pembeli')->count(),
            'baru' => User::where('created_at', '>=', $today)->count(),
            'blacklist' => User::where('status', 'blacklist')->count(),
            'laporan' => Report::where('status', 'terbuka')->count(),
        ];

        $top = OrderItem::query()
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->whereIn('orders.status', self::PAID)
            ->groupBy('order_items.item_id', 'order_items.nama_item')
            ->selectRaw('order_items.nama_item as nama, sum(order_items.jumlah) as terjual, sum(order_items.subtotal) as omzet')
            ->orderByDesc('terjual')->limit(5)->get()
            ->map(fn ($r) => ['nama' => $r->nama, 'terjual' => (int) $r->terjual, 'omzet' => (int) $r->omzet]);

        return [
            'revenue' => $revenue,
            'series' => $series,
            'ops' => $ops,
            'users' => $users,
            'top' => $top,
            'lowStock' => Item::where('status', 'aktif')->where('stok', '<=', 5)->orderBy('stok')->limit(6)->get(['id', 'nama', 'stok']),
            'logs' => ActivityLog::with('user:id,username')->latest()->limit(8)->get()->map(fn ($l) => [
                'id' => $l->id, 'aksi' => $l->aksi, 'keterangan' => $l->keterangan,
                'oleh' => $l->user?->username, 'waktu' => $l->created_at->toIso8601String(),
            ]),
        ];
    }

    // Pendapatan per hari (N hari terakhir) atau per bulan (N bulan terakhir). Dikelompokkan di PHP agar cocok di semua database.
    private function series(int $n, string $unit): array
    {
        $start = $unit === 'day' ? now()->startOfDay()->subDays($n - 1) : now()->startOfMonth()->subMonths($n - 1);
        $key = fn (Carbon $d) => $unit === 'day' ? $d->format('Y-m-d') : $d->format('Y-m');

        $sums = Order::whereIn('status', self::PAID)->where('created_at', '>=', $start)->get(['total', 'created_at'])
            ->groupBy(fn ($o) => $key($o->created_at))->map(fn ($g) => (int) $g->sum('total'));

        $out = [];
        for ($i = 0; $i < $n; $i++) {
            $d = $unit === 'day' ? $start->copy()->addDays($i) : $start->copy()->addMonths($i);
            $out[] = [
                'label' => $unit === 'day' ? $d->locale('id')->isoFormat($n > 7 ? 'D' : 'ddd') : $d->locale('id')->isoFormat('MMM'),
                'value' => $sums[$key($d)] ?? 0,
            ];
        }

        return $out;
    }
}
