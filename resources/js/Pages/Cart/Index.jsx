import PageTitle from '@/Components/PageTitle';
import { rupiah } from '@/Components/format';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import { ShoppingCart, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

export default function Index({ lines }) {
    const ok = (l) => l.aktif && l.stok >= l.jumlah && l.stok > 0;
    const [picked, setPicked] = useState(() => new Set(lines.filter(ok).map((l) => l.id)));
    const [notes, setNotes] = useState({});

    const chosen = useMemo(() => lines.filter((l) => picked.has(l.id) && ok(l)), [lines, picked]);
    const total = chosen.reduce((a, l) => a + l.harga * l.jumlah, 0);
    const missing = chosen.some((l) => l.wajib && !(notes[l.id] ?? '').trim());
    const toggle = (id) => setPicked((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
    const qty = (l, d) => router.patch(route('cart.update', l.id), { jumlah: l.jumlah + d }, { preserveScroll: true });

    const checkout = () => router.post(route('orders.store'), {
        items: chosen.map((l) => ({ item_id: l.item_id, jumlah: l.jumlah, catatan: notes[l.id] ?? '' })),
    });

    return (
        <AuthenticatedLayout>
            <Head title="Keranjang" />
            <PageTitle title="Keranjang" sub="Pilih item yang mau dibayar sekarang." />

            {lines.length === 0 ? (
                <div className="card empty"><ShoppingCart size={40} strokeWidth={1.4} />Keranjangmu masih kosong.
                    <Link href={route('shop.index')} className="link">Lihat Shop</Link></div>
            ) : (
                <div className="card list-card">
                    {lines.map((l, i) => (
                        <div key={l.id} className="cartline" style={{ '--i': i }}>
                            <input type="checkbox" checked={picked.has(l.id) && ok(l)} disabled={!ok(l)} onChange={() => toggle(l.id)} aria-label={`Pilih ${l.nama}`} />
                            <div>
                                <p className="font-semibold">{l.nama}</p>
                                <p className="muted">{l.kategori ?? 'Tanpa kategori'} · {rupiah(l.harga)}</p>
                                {!l.aktif && <span className="badge t-neutral mt-1">Tidak tersedia</span>}
                                {l.aktif && l.stok < l.jumlah && <span className="badge t-warning mt-1">{l.stok === 0 ? 'Stok habis' : `Stok tinggal ${l.stok}`}</span>}
                                {l.label && ok(l) && (
                                    <input className="ctl mt-2" placeholder={`${l.label}${l.wajib ? ' (wajib)' : ''}`}
                                        value={notes[l.id] ?? ''} onChange={(e) => setNotes({ ...notes, [l.id]: e.target.value })} />
                                )}
                            </div>
                            <div className="qty">
                                <button onClick={() => qty(l, -1)} disabled={l.jumlah <= 1} aria-label="Kurangi">−</button>
                                <span>{l.jumlah}</span>
                                <button onClick={() => qty(l, 1)} disabled={l.jumlah >= l.stok} aria-label="Tambah">+</button>
                            </div>
                            <div className="actions">
                                <strong>{rupiah(l.harga * l.jumlah)}</strong>
                                <button className="sbtn danger" onClick={() => router.delete(route('cart.destroy', l.id), { preserveScroll: true })} aria-label="Hapus"><Trash2 size={15} /></button>
                            </div>
                        </div>
                    ))}
                    <div className="summary" style={{ borderTop: '1px solid var(--border)' }}>
                        <div><p className="muted">{chosen.length} item dipilih · kode unik ditambahkan saat checkout</p><p className="price">{rupiah(total)}</p></div>
                        <button className="btn btn-primary" disabled={!chosen.length || missing} onClick={checkout}>Checkout</button>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
