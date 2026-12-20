import AddItemDialog from '@/Components/AddItemDialog';
import ItemCard from '@/Components/ItemCard';
import ItemDetail from '@/Components/ItemDetail';
import PageTitle from '@/Components/PageTitle';
import { GlassButton } from '@/Components/liquid-glass/glass-button';
import { GlassInput } from '@/Components/liquid-glass/glass-input';
import { GlassTabs } from '@/Components/liquid-glass/glass-tabs';
import { usePrefs } from '@/lib/prefs';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import { PackageSearch, Plus, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const sorts = [{ value: 'baru', label: 'Terbaru' }, { value: 'termurah', label: 'Termurah' }, { value: 'terlaris', label: 'Terlaris' }];

export default function Index({ items, categories, filters, canManage }) {
    const { layout } = usePrefs();
    const [adding, setAdding] = useState(false);
    const [q, setQ] = useState(filters.q ?? '');
    const [open, setOpen] = useState(null);
    const first = useRef(true);
    // Tampilan langsung berpindah saat diklik; server menyusul. Tanpa ini lensa tab menunggu balasan server.
    const [urut, setUrut] = useState(filters.urut ?? 'baru');
    const [kat, setKat] = useState(filters.kategori ?? '');
    useEffect(() => { setUrut(filters.urut ?? 'baru'); setKat(filters.kategori ?? ''); }, [filters.urut, filters.kategori]);
    const go = (extra = {}) => router.get(route('shop.index'), { ...filters, q, ...extra }, { preserveState: true, replace: true, preserveScroll: true });

    useEffect(() => {
        if (first.current) { first.current = false; return; }
        const t = setTimeout(() => go(), 350);
        return () => clearTimeout(t);
    }, [q]);

    return (
        <AuthenticatedLayout>
            <Head title="Shop" />
            <PageTitle title="Shop" sub="Voucher, top up, akun, dan item pilihan.">
                {canManage && <GlassButton size="lg" icon={<Plus />} onClick={() => setAdding(true)}>Tambah item</GlassButton>}
            </PageTitle>

            <div className="card filter-card">
                <div className="filter-row">
                    <GlassInput size="lg" className="w-80 max-w-full" value={q} onValueChange={setQ}
                        placeholder="Cari item…" aria-label="Cari item" start={<Search />} />
                    <GlassTabs aria-label="Urutkan" options={sorts} value={urut}
                        onValueChange={(v) => { setUrut(v); go({ urut: v, page: undefined }); }} />
                </div>
                <div className="chips">
                    <button className="chip" data-on={!kat ? '' : undefined} onClick={() => { setKat(''); go({ kategori: undefined, page: undefined }); }}>Semua</button>
                    {categories.map((c) => (
                        <button key={c.id} className="chip" data-on={String(kat) === String(c.id) ? '' : undefined}
                            onClick={() => { setKat(c.id); go({ kategori: c.id, page: undefined }); }}>{c.nama}</button>
                    ))}
                </div>
            </div>

            {items.data.length === 0 ? (
                <div className="card empty"><PackageSearch size={40} strokeWidth={1.4} />Belum ada item yang cocok.</div>
            ) : (
                <div className="grid-items" data-view={layout} key={items.current_page + JSON.stringify(filters)}>
                    {items.data.map((it, i) => <ItemCard key={it.id} item={it} i={i} onOpen={setOpen} />)}
                </div>
            )}

            {items.last_page > 1 && (
                <div className="pager">
                    {items.links.map((l, i) => l.url ? (
                        <Link key={i} href={l.url} preserveScroll className="chip" data-on={l.active ? '' : undefined}
                            dangerouslySetInnerHTML={{ __html: l.label }} />
                    ) : null)}
                </div>
            )}

            <ItemDetail item={open} onClose={() => setOpen(null)} />
            {canManage && <AddItemDialog open={adding} onOpenChange={setAdding} categories={categories} />}
        </AuthenticatedLayout>
    );
}
