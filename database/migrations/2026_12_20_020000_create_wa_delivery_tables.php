<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('wa_templates', function (Blueprint $table) {
            $table->id();
            $table->string('nama');
            $table->text('isi');
            $table->timestamps();
        });

        Schema::create('wa_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->nullable()->constrained()->cascadeOnDelete();
            $table->foreignId('order_item_id')->nullable()->unique()->constrained()->nullOnDelete();
            $table->string('tujuan', 20);
            $table->text('isi')->nullable();      // terenkripsi; dikosongkan setelah terkirim
            $table->text('isi_mask');             // versi aman (rahasia disamarkan) untuk riwayat
            $table->enum('status', ['antri', 'terkirim', 'gagal', 'dibatalkan'])->default('antri');
            $table->unsignedTinyInteger('percobaan')->default(0);
            $table->text('error')->nullable();
            $table->timestamp('dikirim_pada')->nullable();
            $table->timestamps();

            $table->index(['status', 'dikirim_pada']);
        });

        Schema::table('store_settings', function (Blueprint $table) {
            $table->boolean('wa_aktif')->default(false);
            $table->boolean('wa_dijeda')->default(false);
            $table->string('wa_dijeda_alasan')->nullable();
        });

        Schema::table('users', function (Blueprint $table) {
            $table->boolean('wa_optin')->default(false);
        });

        Schema::table('items', function (Blueprint $table) {
            $table->foreignId('wa_template_id')->nullable()->constrained('wa_templates')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('items', function (Blueprint $table) {
            $table->dropConstrainedForeignId('wa_template_id');
        });
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn('wa_optin'));
        Schema::table('store_settings', fn (Blueprint $t) => $t->dropColumn(['wa_aktif', 'wa_dijeda', 'wa_dijeda_alasan']));
        Schema::dropIfExists('wa_messages');
        Schema::dropIfExists('wa_templates');
    }
};
