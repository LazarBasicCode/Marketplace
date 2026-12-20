<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Support\Audit;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AccountController extends Controller
{
    public function index(Request $request)
    {
        $users = User::query()
            ->withCount('orders')
            ->when($request->query('q'), fn ($q, $s) => $q->where(fn ($w) => $w->where('nama', 'like', "%{$s}%")->orWhere('username', 'like', "%{$s}%")->orWhere('email', 'like', "%{$s}%")))
            ->orderByRaw("role = 'dev' desc")->latest()->limit(200)->get()
            ->map(fn (User $u) => [
                'id' => $u->id, 'nama' => $u->nama, 'username' => $u->username, 'email' => $u->email, 'role' => $u->role,
                'status' => $u->status, 'alasan' => $u->alasan_blacklist, 'pesanan' => $u->orders_count,
                'bergabung' => $u->created_at?->toIso8601String(),
            ]);

        return Inertia::render('Accounts/Index', ['users' => $users, 'q' => $request->query('q', ''), 'meId' => $request->user()->id]);
    }

    public function blacklist(Request $request, User $user)
    {
        $data = $request->validate(['alasan' => ['required', 'string', 'max:255']]);
        if ($user->isDev()) {
            return back()->with('error', 'Akun Dev tidak bisa diblacklist.');
        }
        $user->update(['status' => 'blacklist', 'alasan_blacklist' => $data['alasan']]);
        Audit::log($request->user(), 'akun.blacklist', $user->username.': '.$data['alasan']);

        return back()->with('status', "@{$user->username} diblacklist.");
    }

    public function unblacklist(Request $request, User $user)
    {
        $user->update(['status' => 'aktif', 'alasan_blacklist' => null]);
        Audit::log($request->user(), 'akun.aktifkan', $user->username);

        return back()->with('status', "@{$user->username} diaktifkan kembali.");
    }
}
