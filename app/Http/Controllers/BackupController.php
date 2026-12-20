<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Support\Audit;
use App\Support\BackupService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use RuntimeException;
use Throwable;

class BackupController extends Controller
{
    public function index()
    {
        return Inertia::render('Backup/Index', [
            'backups' => BackupService::list(),
            'counts' => BackupService::currentCounts(),
            'zipOk' => BackupService::zipAvailable(),
        ]);
    }

    public function store(Request $request)
    {
        try {
            $path = BackupService::create($request->user()->username);
        } catch (Throwable $e) {
            report($e);

            return back()->with('error', $e instanceof RuntimeException ? $e->getMessage() : 'Gagal membuat backup. Cek storage/logs/laravel.log.');
        }
        Audit::log($request->user(), 'backup.buat', basename($path));

        return back()->with('status', 'Backup dibuat: '.basename($path));
    }

    public function download(string $file)
    {
        $path = BackupService::resolveStored($file);
        abort_unless($path, 404);

        return response()->download($path, basename($path));
    }

    public function destroy(Request $request, string $file)
    {
        $path = BackupService::resolveStored($file);
        abort_unless($path, 404);
        @unlink($path);
        Audit::log($request->user(), 'backup.hapus', $file);

        return back()->with('status', 'Backup dihapus: '.$file);
    }

    public function restore(Request $request)
    {
        $data = $request->validate([
            'stored' => ['nullable', 'string', 'max:200'],
            'file' => ['nullable', 'file', 'max:102400'],
            'confirm' => ['required', 'in:PULIHKAN'],
        ], ['confirm.in' => 'Ketik PULIHKAN (huruf besar) untuk mengonfirmasi.']);

        $actor = $request->user();
        $uploaded = $request->file('file');
        $path = $uploaded ? $uploaded->getRealPath() : (($data['stored'] ?? null) ? BackupService::resolveStored($data['stored']) : null);
        if (! $path) {
            return back()->with('error', 'Pilih file backup atau unggah file ZIP.');
        }

        try {
            BackupService::restore($path);
        } catch (Throwable $e) {
            report($e);

            return back()->with('error', $e instanceof RuntimeException ? $e->getMessage() : 'Pemulihan gagal. Cek storage/logs/laravel.log.');
        }

        // Akun yang sedang login bisa saja tidak ada di backup.
        if (! User::find($actor->id)) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()->route('login')->with('status', 'Data dipulihkan. Silakan masuk kembali.');
        }
        Audit::log($actor, 'backup.pulihkan', $uploaded ? $uploaded->getClientOriginalName() : $data['stored']);

        return back()->with('status', 'Data berhasil dipulihkan.');
    }
}
