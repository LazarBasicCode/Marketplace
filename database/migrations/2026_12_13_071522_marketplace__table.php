<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Profil Toko Penjual (Menyimpan QRIS aktif & jam operasional)
        Schema::create('shop_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('nama_toko');
            $table->string('banner')->nullable();
            $table->text('deskripsi')->nullable();
            $table->string('qris_image');
            $table->string('nama_qris')->nullable();
            $table->boolean('is_open')->default(true);
            $table->string('jam_operasional')->nullable();
            $table->text('catatan_otomatis')->nullable();
            $table->timestamps();
        });

        // 2. Pengajuan Menjadi Penjual
        Schema::create('seller_applications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('nama_toko');
            $table->string('qris_image');
            $table->string('nama_qris')->nullable();
            $table->enum('status', ['menunggu', 'disetujui', 'ditolak'])->default('menunggu');
            $table->text('catatan')->nullable();
            $table->foreignId('diperiksa_oleh')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('diperiksa_pada')->nullable();
            $table->timestamps();
        });

        // 3. Kategori Item
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->string('nama');
            $table->string('slug')->unique();
            $table->timestamps();
        });

        // 4. Produk / Item
        Schema::create('items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('penjual_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('category_id')->nullable()->constrained()->nullOnDelete();
            $table->string('nama');
            $table->text('deskripsi')->nullable();
            $table->unsignedBigInteger('harga');
            $table->unsignedInteger('stok')->default(0);
            $table->string('label_data_pembeli')->nullable(); // Misal: "ID Game & Server"
            $table->boolean('wajib_diisi')->default(false);
            $table->string('foto')->nullable();
            $table->enum('status', ['aktif', 'disembunyikan'])->default('aktif');
            $table->timestamps();
            $table->softDeletes();
        });

        // 5. Keranjang Belanja
        Schema::create('carts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('item_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('jumlah')->default(1);
            $table->timestamps();
        });

        // 6. Pesanan (Dipecah per penjual)
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('kode_pesanan')->unique();
            $table->foreignId('pembeli_id')->constrained('users');
            $table->foreignId('penjual_id')->constrained('users');
            $table->unsignedBigInteger('subtotal');
            $table->unsignedSmallInteger('kode_unik'); // 1 - 999
            $table->unsignedBigInteger('total');
            $table->string('qris_snapshot'); // Menyimpan QRIS saat order dibuat
            $table->enum('status', [
                'menunggu_pembayaran',
                'menunggu_konfirmasi',
                'diproses',
                'dikirim',
                'selesai',
                'ditolak',
                'dibatalkan',
                'dalam_sengketa'
            ])->default('menunggu_pembayaran');
            $table->unsignedTinyInteger('jumlah_upload_bukti')->default(0);
            $table->enum('status_refund', ['tidak_ada', 'menunggu', 'selesai'])->default('tidak_ada');
            $table->string('bukti_refund')->nullable();
            $table->text('catatan_refund')->nullable();
            $table->timestamp('batas_bayar')->nullable();
            $table->timestamp('dikirim_pada')->nullable();
            $table->timestamp('selesai_otomatis_pada')->nullable();
            $table->timestamps();
        });

        // 7. Detail Item dalam Pesanan
        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('item_id')->nullable()->constrained()->nullOnDelete();
            $table->string('nama_item');
            $table->unsignedBigInteger('harga_satuan');
            $table->unsignedInteger('jumlah');
            $table->unsignedBigInteger('subtotal');
            $table->text('catatan_pembeli')->nullable(); // ID Game / Email tujuan
            $table->text('catatan_penjual')->nullable(); // Kode voucher / link item
            $table->string('bukti_kirim')->nullable();
            $table->timestamps();
        });

        // 8. Pembayaran / Upload Bukti Bayar
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->string('bukti_bayar');
            $table->enum('status', ['menunggu', 'diterima', 'ditolak'])->default('menunggu');
            $table->text('catatan')->nullable();
            $table->foreignId('dikonfirmasi_oleh')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('dikonfirmasi_pada')->nullable();
            $table->timestamps();
        });

        // 9. Fitur Tambahan (Favorit, Ulasan, Laporan, Pengumuman, Pengaturan)
        Schema::create('favorites', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('item_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['user_id', 'item_id']);
        });

        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('item_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('rating'); // 1 - 5
            $table->text('komentar')->nullable();
            $table->timestamps();
        });

        Schema::create('reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pelapor_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('order_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('terlapor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('subjek');
            $table->text('deskripsi');
            $table->string('lampiran')->nullable();
            $table->enum('status', ['terbuka', 'diproses', 'selesai'])->default('terbuka');
            $table->text('keputusan_dev')->nullable();
            $table->timestamps();
        });

        Schema::create('announcements', function (Blueprint $table) {
            $table->id();
            $table->string('judul');
            $table->text('isi');
            $table->enum('target_role', ['semua', 'pembeli', 'penjual'])->default('semua');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('activity_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('aksi');
            $table->text('keterangan')->nullable();
            $table->string('ip_address')->nullable();
            $table->timestamps();
        });

        Schema::create('user_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('theme_mode')->default('system'); // light, dark, system
            $table->string('accent_color')->default('blue');
            $table->string('font_size')->default('normal');
            $table->string('product_layout')->default('grid');
            $table->string('button_style')->default('rounded');
            $table->boolean('animations_enabled')->default(true);
            $table->string('language')->default('id');
            $table->boolean('notif_pesanan')->default(true);
            $table->boolean('notif_pembayaran')->default(true);
            $table->boolean('notif_promo')->default(true);
            $table->json('privacy_settings')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_settings');
        Schema::dropIfExists('activity_logs');
        Schema::dropIfExists('announcements');
        Schema::dropIfExists('reports');
        Schema::dropIfExists('reviews');
        Schema::dropIfExists('favorites');
        Schema::dropIfExists('payments');
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('carts');
        Schema::dropIfExists('items');
        Schema::dropIfExists('categories');
        Schema::dropIfExists('seller_applications');
        Schema::dropIfExists('shop_profiles');
    }
};
