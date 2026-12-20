import DevDashboard from '@/Components/DevDashboard';
import ItemCard from '@/Components/ItemCard';
import ItemDetail from '@/Components/ItemDetail';
import PageTitle from '@/Components/PageTitle';
import { usePrefs } from '@/lib/prefs';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, usePage } from '@inertiajs/react';
import { Megaphone, AlertTriangle, CheckCircle2, Clock, Package, Store, Truck, Wallet } from 'lucide-react';
import { useState } from 'react';

const icons = { package: Package, clock: Clock, truck: Truck, alert: AlertTriangle, wallet: Wallet, check: CheckCircle2 };

function Section({ title, sub, items, onOpen }) {
    const { layout } = usePrefs();
    if (!items.length) return null;
    return (
        <section className="section">
            <div className="section-head">
                <div><h2 className="list-title">{title}</h2><p className="list-sub">{sub}</p></div>
                <Link href={route('shop.index')} className="link">Lihat semua</Link>
            </div>
            <div className="grid-items" data-view={layout}>{items.map((it, i) => <ItemCard key={it.id} item={it} i={i} onOpen={onOpen} />)}</div>
        </section>
    );
}

export default function Dashboard({ stats, baru, terlaris, toko, pengumuman, dev }) {
    const user = usePage().props.auth.user;
    const [open, setOpen] = useState(null);

    return (
        <AuthenticatedLayout>
            <Head title="Dashboard" />
            <PageTitle title={user ? `Halo, ${user.nama}` : 'Selamat datang'}
                sub={dev ? 'Ringkasan penjualan dan aktivitas tokomu.' : user ? 'Ringkasan aktivitasmu hari ini.' : 'Kamu masuk sebagai tamu. Lihat-lihat dulu, login saat mau membeli.'} />

            {pengumuman && (
                <div className="card note-card">
                    <Megaphone size={20} />
                    <div><p className="font-semibold">{pengumuman.judul}</p><p className="muted" style={{ whiteSpace: 'pre-wrap' }}>{pengumuman.isi}</p></div>
                </div>
            )}

            {dev && <DevDashboard dev={dev} />}

            {!user && (
                <div className="card hero">
                    <div>
                        <h2>Belanja item digital dengan mudah</h2>
                        <p>Voucher, top up, akun, dan aplikasi premium. Masuk untuk membeli, menyimpan favorit, dan melacak pesananmu.</p>
                    </div>
                    <div className="hero-actions">
                        <Link href={route('login')} className="btn btn-primary">Masuk</Link>
                        <Link href={route('register')} className="btn">Daftar</Link>
                    </div>
                </div>
            )}

            {stats.length > 0 && (
                <div className="stat-grid">
                    {stats.map(([label, value, tone, icon], i) => {
                        const Icon = icons[icon];
                        return (
                            <div key={label} className="stat-card static" style={{ '--i': i }}>
                                <div><p className="stat-label">{label}</p><p className="stat-value">{value}</p></div>
                                <span className={`ico t-${tone}`}><Icon size={22} /></span>
                            </div>
                        );
                    })}
                </div>
            )}

            <div className={`card store-card ${dev ? 'hide' : ''}`}>
                <span className="ico t-primary"><Store size={22} /></span>
                <div>
                    <p className="font-semibold">{toko.nama}</p>
                    <p className="muted">{toko.catatan || 'Item dikirim setelah pembayaran dikonfirmasi.'}{toko.jam ? ` · ${toko.jam}` : ''}</p>
                </div>
                <span className={`badge ${toko.buka ? 't-success' : 't-danger'}`}>{toko.buka ? 'Buka' : 'Tutup'}</span>
            </div>

            {!dev && <>
            <Section title="Item terbaru" sub="Baru ditambahkan ke toko." items={baru} onOpen={setOpen} />
            <Section title="Item terlaris" sub="Paling banyak dibeli." items={terlaris} onOpen={setOpen} />
            </>}

            <ItemDetail item={open} onClose={() => setOpen(null)} />
        </AuthenticatedLayout>
    );
}
