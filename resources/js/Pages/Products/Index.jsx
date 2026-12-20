import AddItemDialog from '@/Components/AddItemDialog';
import PageTitle from '@/Components/PageTitle';
import PromptDialog from '@/Components/PromptDialog';
import { rupiah } from '@/Components/format';
import { GlassButton } from '@/Components/liquid-glass/glass-button';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';
import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

const COLS = 'minmax(0,2fr) minmax(0,1fr) minmax(0,1fr) 6rem 9rem';

export default function Index({ items, categories }) {
    const [editing, setEditing] = useState(null); // null | 'new' | item
    const [removing, setRemoving] = useState(null);
    const low = items.filter((i) => i.status === 'aktif' && i.stok <= 5).length;

    return (
        <AuthenticatedLayout>
            <Head title="Kelola Produk" />
            <PageTitle title="Kelola Produk" sub={`${items.length} item · ${low} stok menipis`}>
                <GlassButton size="lg" icon={<Plus />} onClick={() => setEditing('new')}>Tambah item</GlassButton>
            </PageTitle>

            <div className="card list-card"><div className="tscroll">
                <div className="cols th" style={{ '--cols': COLS }}><span>Item</span><span>Harga</span><span>Stok</span><span>Status</span><span>Aksi</span></div>
                {items.length === 0 && <div className="empty">Belum ada item. Klik “Tambah item”.</div>}
                {items.map((it, i) => (
                    <div key={it.id} className="row" style={{ '--i': i }}>
                        <div className="cols row-main" style={{ '--cols': COLS, cursor: 'default' }}>
                            <div><p className="mono">{it.nama}</p><p className="muted">{it.kategori ?? 'Tanpa kategori'} · {it.terjual} terjual</p></div>
                            <div className="total">{rupiah(it.harga)}</div>
                            <div><span className={`badge ${it.stok === 0 ? 't-danger' : it.stok <= 5 ? 't-warning' : 't-success'}`}>{it.stok}</span></div>
                            <div><span className={`badge ${it.status === 'aktif' ? 't-success' : 't-neutral'}`}>{it.status === 'aktif' ? 'Aktif' : 'Tersembunyi'}</span></div>
                            <div className="actions">
                                <button className="sbtn" onClick={() => setEditing(it)} aria-label="Ubah"><Pencil size={14} /></button>
                                <button className="sbtn" onClick={() => router.patch(route('items.toggle', it.id), {}, { preserveScroll: true })}
                                    aria-label={it.status === 'aktif' ? 'Sembunyikan' : 'Tampilkan'}>{it.status === 'aktif' ? <EyeOff size={14} /> : <Eye size={14} />}</button>
                                <button className="sbtn danger" onClick={() => setRemoving(it)} aria-label="Hapus"><Trash2 size={14} /></button>
                            </div>
                        </div>
                    </div>
                ))}
            </div></div>

            <AddItemDialog key={editing?.id ?? 'new'} open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}
                categories={categories} item={editing && editing !== 'new' ? editing : undefined} />
            <PromptDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)} title="Hapus item?"
                description={removing ? `${removing.nama} akan dihapus dari toko. Riwayat pesanan tetap aman.` : ''}
                confirmLabel="Hapus" onSubmit={() => router.delete(route('items.destroy', removing.id), { preserveScroll: true })} />
        </AuthenticatedLayout>
    );
}
