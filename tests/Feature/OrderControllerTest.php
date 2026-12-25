<?php

namespace Tests\Feature;

use App\Mail\OrderDeliveryMail;
use App\Models\Item;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class OrderControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_dev_shipping_order_queues_delivery_email_to_buyer(): void
    {
        $buyer = $this->buyer();
        $dev = $this->dev();
        $order = $this->order($buyer);
        $orderItem = $order->items->first();
        $deliveryData = "Username: budi01\nPassword: test-secret";
        Mail::fake();

        $response = $this->actingAs($dev)->post(route('orders.kirim', $order), [
            'catatan' => [$orderItem->id => $deliveryData],
        ]);

        $response->assertRedirect()->assertSessionHasNoErrors();
        $this->assertDatabaseHas('orders', ['id' => $order->id, 'status' => 'dikirim']);
        $this->assertDatabaseHas('order_items', ['id' => $orderItem->id, 'catatan_dev' => $deliveryData]);
        Mail::assertQueued(OrderDeliveryMail::class, fn (OrderDeliveryMail $mail): bool => $mail->hasTo($buyer->email) && $mail->order->is($order));
    }

    public function test_dev_cannot_ship_order_without_delivery_data(): void
    {
        $buyer = $this->buyer();
        $dev = $this->dev();
        $order = $this->order($buyer);
        $orderItem = $order->items->first();
        Mail::fake();

        $response = $this->actingAs($dev)->post(route('orders.kirim', $order), [
            'catatan' => [$orderItem->id => '   '],
        ]);

        $response->assertInvalid(['catatan.'.$orderItem->id => 'Isi data pengiriman untuk setiap item.']);
        $this->assertDatabaseHas('orders', ['id' => $order->id, 'status' => 'diproses']);
        $this->assertDatabaseHas('order_items', ['id' => $orderItem->id, 'catatan_dev' => null]);
        Mail::assertNothingOutgoing();
    }

    public function test_buyer_cannot_ship_an_order_or_queue_delivery_email(): void
    {
        $buyer = $this->buyer();
        $order = $this->order($buyer);
        Mail::fake();

        $response = $this->actingAs($buyer)->post(route('orders.kirim', $order), [
            'catatan' => [$order->items->first()->id => 'test-secret'],
        ]);

        $response->assertForbidden();
        $this->assertDatabaseHas('orders', ['id' => $order->id, 'status' => 'diproses']);
        Mail::assertNothingOutgoing();
    }

    public function test_accepting_payment_does_not_send_delivery_email_before_data_exists(): void
    {
        $buyer = $this->buyer();
        $dev = $this->dev();
        $order = $this->order($buyer, 'menunggu_konfirmasi');
        Payment::create(['order_id' => $order->id, 'bukti_bayar' => 'proof.jpg']);
        Mail::fake();

        $response = $this->actingAs($dev)->post(route('orders.terima', $order));

        $response->assertRedirect()->assertSessionHasNoErrors();
        $this->assertDatabaseHas('orders', ['id' => $order->id, 'status' => 'diproses']);
        Mail::assertNothingOutgoing();
    }

    private function buyer(): User
    {
        return User::create([
            'nama' => 'Budi',
            'username' => 'budi',
            'email' => 'budi@example.test',
            'password' => 'secret123',
            'role' => 'pembeli',
        ]);
    }

    private function dev(): User
    {
        return User::create([
            'nama' => 'Dev',
            'username' => 'dev',
            'email' => 'dev@example.test',
            'password' => 'secret123',
            'role' => 'dev',
        ]);
    }

    private function order(User $buyer, string $status = 'diproses'): Order
    {
        $item = Item::create(['nama' => 'Akun Game', 'harga' => 100000, 'stok' => 5]);
        $order = Order::create([
            'kode_pesanan' => 'INV-TEST-1',
            'pembeli_id' => $buyer->id,
            'subtotal' => 100000,
            'kode_unik' => 12,
            'total' => 100012,
            'qris_snapshot' => 'qris.png',
            'status' => $status,
        ]);
        $order->items()->create([
            'item_id' => $item->id,
            'nama_item' => $item->nama,
            'harga_satuan' => $item->harga,
            'jumlah' => 1,
            'subtotal' => $item->harga,
        ]);

        return $order->fresh('items');
    }
}
