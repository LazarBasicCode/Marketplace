<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('store_settings', function (Blueprint $table) {
            // Warna beat pilihan Dev (#rrggbb). Kosong = otomatis mengikuti mode terang/gelap.
            $table->string('bg_beat_warna', 7)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('store_settings', function (Blueprint $table) {
            $table->dropColumn('bg_beat_warna');
        });
    }
};
