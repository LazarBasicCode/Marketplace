<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('jobs')) {
            DB::table('jobs')->where('queue', 'wa')->delete();
        }

        if (Schema::hasTable('activity_logs')) {
            DB::table('activity_logs')->where('aksi', 'like', 'wa.%')->delete();
        }

        if (Schema::hasColumn('items', 'wa_template_id')) {
            Schema::table('items', function (Blueprint $table) {
                $table->dropConstrainedForeignId('wa_template_id');
            });
        }

        Schema::dropIfExists('wa_messages');
        Schema::dropIfExists('wa_templates');

        foreach ([
            'users' => ['no_wa', 'wa_optin'],
            'store_settings' => [
                'kontak_wa',
                'wa_aktif',
                'wa_dijeda',
                'wa_dijeda_alasan',
                'wa_bot_nama',
                'wa_owner',
                'wa_banner',
            ],
        ] as $tableName => $columns) {
            if (! Schema::hasTable($tableName)) {
                continue;
            }

            $existingColumns = array_values(array_filter(
                $columns,
                fn (string $column): bool => Schema::hasColumn($tableName, $column),
            ));

            if ($existingColumns !== []) {
                Schema::table($tableName, function (Blueprint $table) use ($existingColumns) {
                    $table->dropColumn($existingColumns);
                });
            }
        }
    }

    public function down(): void
    {
        throw new LogicException('WhatsApp data was permanently deleted and cannot be restored.');
    }
};
