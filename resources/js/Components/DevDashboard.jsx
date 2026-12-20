import { rupiah } from '@/Components/format';
import { GlassTabs } from '@/Components/liquid-glass/glass-tabs';
import { Link } from '@inertiajs/react';
import { AlertTriangle, CalendarDays, Clock, Coins, Package, TrendingUp, Truck, Wallet } from 'lucide-react';
import { useState } from 'react';

const icons = { clock: Clock, truck: Truck, alert: AlertTriangle, package: Package };
const revIcons = [Wallet, CalendarDays, TrendingUp, Coins];
const ranges = [{ value: '7', label: '7 hari' }, { value: '30', label: '30 hari' }, { value: '365', label: '1 tahun' }];

function Bars({ data }) {
    const max = Math.max(1, ...data.map((d) => d.value));
    const dense = data.length > 12;
    return (
        <div className="bars" role="img" aria-label="Grafik pendapatan">
            {data.map((d, i) => (
                <div key={i} className="bar" title={`${d.label}: ${rupiah(d.value)}`}>
                    <i style={{ height: `${(d.value / max) * 100}%`, '--i': i }} />
                    <span>{dense && i % 5 !== 0 ? '' : d.label}</span>
                </div>
            ))}
        </div>
    );
}

const ago = (iso) => {
    const m = Math.round((Date.now() - new Date(iso)) / 60000);
    return m < 1 ? 'baru saja' : m < 60 ? `${m} mnt lalu` : m < 1440 ? `${Math.round(m / 60)} jam lalu` : `${Math.round(m / 1440)} hari lalu`;
};

export default function DevDashboard({ dev }) {
    const [range, setRange] = useState('7');
    const series = dev.series[range];
    const total = series.reduce((a, d) => a + d.value, 0);

    return (
        <>
            <div className="stat-grid">
                {dev.revenue.map(([label, value], i) => {
                    const Icon = revIcons[i];
                    return (
                        <div key={label} className="stat-card static" style={{ '--i': i }}>
                            <div><p className="stat-label">{label}</p><p className="stat-value">{rupiah(value)}</p></div>
                            <span className="ico t-success"><Icon size={22} /></span>
                        </div>
                    );
                })}
            </div>

            <div className="stat-grid">
                {dev.ops.map(([label, value, tone, icon], i) => {
                    const Icon = icons[icon];
                    return (
                        <Link key={label} href={icon === 'clock' || icon === 'truck' ? route('orders.index') : route('products.index')}
                            className="stat-card" style={{ '--i': i + 4 }}>
                            <div><p className="stat-label">{label}</p><p className="stat-value">{value}</p></div>
                            <span className={`ico t-${tone}`}><Icon size={22} /></span>
                        </Link>
                    );
                })}
            </div>

            <div className="dash-grid">
                <section className="card panel">
                    <div className="section-head">
                        <div><h2 className="list-title">Grafik penjualan</h2><p className="list-sub">{rupiah(total)} dalam periode ini</p></div>
                        <GlassTabs aria-label="Periode" options={ranges} value={range} onValueChange={setRange} />
                    </div>
                    <Bars key={range} data={series} />
                </section>

                <section className="card panel">
                    <h2 className="list-title">Item terlaris</h2>
                    {dev.top.length === 0 && <p className="muted mt-3">Belum ada penjualan.</p>}
                    {dev.top.map((t, i) => (
                        <div key={t.nama} className="mini" style={{ '--i': i }}>
                            <span className="rank">{i + 1}</span>
                            <div><p className="font-semibold">{t.nama}</p><p className="muted">{t.terjual} terjual</p></div>
                            <strong>{rupiah(t.omzet)}</strong>
                        </div>
                    ))}
                </section>
            </div>

            <div className="dash-grid three">
                <section className="card panel">
                    <h2 className="list-title">Stok menipis</h2>
                    {dev.lowStock.length === 0 && <p className="muted mt-3">Semua stok aman.</p>}
                    {dev.lowStock.map((it) => (
                        <div key={it.id} className="mini"><div><p className="font-semibold">{it.nama}</p></div>
                            <span className={`badge ${it.stok === 0 ? 't-danger' : 't-warning'}`}>{it.stok === 0 ? 'Habis' : `Sisa ${it.stok}`}</span></div>
                    ))}
                </section>

                <section className="card panel">
                    <h2 className="list-title">Pengguna</h2>
                    <div className="kv"><span>Total akun</span><strong>{dev.users.total}</strong></div>
                    <div className="kv"><span>Pembeli</span><strong>{dev.users.pembeli}</strong></div>
                    <div className="kv"><span>Baru hari ini</span><strong>{dev.users.baru}</strong></div>
                    <div className="kv"><span>Diblacklist</span><strong>{dev.users.blacklist}</strong></div>
                    <div className="kv"><span>Laporan terbuka</span><strong>{dev.users.laporan}</strong></div>
                </section>

                <section className="card panel">
                    <h2 className="list-title">Aktivitas terbaru</h2>
                    {dev.logs.length === 0 && <p className="muted mt-3">Belum ada aktivitas.</p>}
                    {dev.logs.map((l) => (
                        <div key={l.id} className="mini"><div><p className="font-semibold">{l.aksi}</p><p className="muted truncate">{l.oleh ? `@${l.oleh}` : 'sistem'}{l.keterangan ? ` · ${l.keterangan}` : ''}</p></div>
                            <span className="muted">{ago(l.waktu)}</span></div>
                    ))}
                </section>
            </div>
        </>
    );
}
