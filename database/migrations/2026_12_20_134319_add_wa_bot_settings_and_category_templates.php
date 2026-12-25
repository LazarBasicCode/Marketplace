<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('store_settings', function (Blueprint $table) {
            $table->string('wa_bot_nama', 60)->nullable();
            $table->string('wa_owner', 20)->nullable();
            $table->string('wa_banner')->nullable();
        });

        Schema::table('wa_templates', function (Blueprint $table) {
            $table->foreignId('category_id')->nullable()->unique()->constrained()->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('wa_templates', function (Blueprint $table) {
            $table->dropUnique(['category_id']);
            $table->dropConstrainedForeignId('category_id');
        });

        Schema::table('store_settings', function (Blueprint $table) {
            $table->dropColumn(['wa_bot_nama', 'wa_owner', 'wa_banner']);
        });
    }
};
