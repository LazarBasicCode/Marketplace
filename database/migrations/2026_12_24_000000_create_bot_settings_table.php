<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bot_settings', function (Blueprint $table) {
            $table->id();
            $table->string('nama_bot', 60)->default('Item Store');
            $table->string('footer', 120)->nullable();
            $table->string('gambar')->nullable();
            $table->string('audio')->nullable();
            $table->boolean('kirim_gambar')->default(true);
            $table->boolean('kirim_audio')->default(false);
            $table->boolean('notif_aktif')->default(false);
            $table->string('nomor_dev', 20)->nullable();
            $table->json('templates')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bot_settings');
    }
};
