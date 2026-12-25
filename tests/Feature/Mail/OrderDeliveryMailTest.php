<?php

namespace Tests\Feature\Mail;

use App\Mail\OrderDeliveryMail;
use App\Models\Item;
use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrderDeliveryMailTest extends TestCase
{
    use RefreshDatabase;

    public function test_email_contains_order_context_and_delivery_data(): void
    {
        $buyer = User::create([
            'nama' => 'Budi',
            'username' => 'budi',
            'email' => 'budi@example.test',
            'password' => 'secret123',
            'role' => 'pembeli',
        ]);
        $item = Item::create(['nama' => 'Akun Game', 'harga' => 100000, 'stok' => 5]);
        $order = Order::create([
            'kode_pesanan' => 'INV-TEST-1',
            'pembeli_id' => $buyer->id,
            'subtotal' => 100000,
            'kode_unik' => 12,
            'total' => 100012,
            'qris_snapshot' => 'qris.png',
            'status' => 'dikirim',
        ]);
        $order->items()->create([
            'item_id' => $item->id,
            'nama_item' => $item->nama,
            'harga_satuan' => $item->harga,
            'jumlah' => 1,
            'subtotal' => $item->harga,
            'catatan_dev' => "Username: budi01\nPassword: test-secret",
        ]);
        $mail = new OrderDeliveryMail($order);

        $mail->assertHasSubject('Data pesanan INV-TEST-1');
        $mail->assertSeeInText('INV-TEST-1');
        $mail->assertSeeInText('Akun Game');
        $mail->assertSeeInText('Budi');
        $mail->assertSeeInText('test-secret');
    }
}
