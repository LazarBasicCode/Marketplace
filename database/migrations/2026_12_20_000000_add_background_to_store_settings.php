<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('store_settings', function (Blueprint $table) {
            $table->string('bg_image')->nullable();
            $table->string('bg_lagu')->nullable();
            $table->string('bg_lagu_nama')->nullable();
            $table->boolean('bg_beat')->default(true);
        });
    }

    public function down(): void
    {
        Schema::table('store_settings', function (Blueprint $table) {
            $table->dropColumn(['bg_image', 'bg_lagu', 'bg_lagu_nama', 'bg_beat']);
        });
    }
};
