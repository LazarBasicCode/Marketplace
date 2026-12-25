<x-mail::message>
# Pesanan {{ $order->kode_pesanan }} siap

Hai {{ $order->pembeli->nama }},

Detail pengiriman pesananmu:

@foreach ($order->items as $item)
## {{ $item->nama_item }} ({{ $item->jumlah }} unit)

<x-mail::panel>
{{ $item->catatan_dev }}
</x-mail::panel>
@endforeach

<x-mail::button :url="route('orders.index')">
Lihat pesanan
</x-mail::button>

Terima kasih,<br>
{{ config('app.name') }}
</x-mail::message>
