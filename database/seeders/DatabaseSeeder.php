<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Akun Dev Utama
        \App\Models\User::create([
            'nama' => 'Developer Utama',
            'username' => 'devmaster',
            'email' => 'dev@itemstore.test',
            'password' => bcrypt('password123'),
            'role' => 'dev',
            'tanggal_lahir' => '2000-01-01',
            'tempat_lahir' => 'Malang',
        ]);

        // Pengaturan toko (QRIS diunggah Dev lewat Settings)
        \App\Models\StoreSetting::current();

        // Kategori Awal
        $categories = ['Voucher Game', 'Akun Game', 'Item In-Game', 'Top Up', 'Aplikasi Premium'];
        foreach ($categories as $cat) {
            \App\Models\Category::create([
                'nama' => $cat,
                'slug' => \Illuminate\Support\Str::slug($cat),
            ]);
        }
    }
}
