import PageTitle from '@/Components/PageTitle';
import { GlassInput } from '@/Components/liquid-glass/glass-input';
import { GlassTabs } from '@/Components/liquid-glass/glass-tabs';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PromptDialog from '@/Components/PromptDialog';
import { Head, router } from '@inertiajs/react';
import { CheckCircle2, ChevronDown, Clock, ReceiptText, Search, Truck, Wallet } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

const rupiah = (n) => 'Rp ' + new Intl.NumberFormat('id-ID').format(n);
const status = {
    menunggu_pembayaran: ['Belum dibayar', 'warning'], menunggu_konfirmasi: ['Menunggu konfirmasi', 'info'],
    diproses: ['Diproses', 'primary'], dikirim: ['Dikirim', 'info'], selesai: ['Selesai', 'success'],
    ditolak: ['Ditolak', 'danger'], dibatalkan: ['Dibatalkan', 'neutral'], dalam_sengketa: ['Sengketa', 'warning'],
};
const flow = ['menunggu_pembayaran', 'menunggu_konfirmasi', 'diproses', 'dikirim', 'selesai'];
const flowLabel = ['Dibuat', 'Konfirmasi', 'Diproses', 'Dikirim', 'Selesai'];
const dead = ['ditolak', 'dibatalkan', 'dalam_sengketa'];
const tabs = [['semua', 'Semua'], ['menunggu_pembayaran', 'Belum dibayar'], ['menunggu_konfirmasi', 'Konfirmasi'], ['diproses', 'Diproses'], ['dikirim', 'Dikirim'], ['selesai', 'Selesai'], ['batal', 'Batal']];

function Countdown({ to }) {
    const [left, setLeft] = useState(() => new Date(to) - Date.now());
    useEffect(() => { const t = setInterval(() => setLeft(new Date(to) - Date.now()), 1000); return () => clearInterval(t); }, [to]);
    if (left <= 0) return <span className="count">waktu habis</span>;
    const s = Math.floor(left / 1000);
    return <span className="count">{String(Math.floor(s / 60)).padStart(2, '0')}:{String(s % 60).padStart(2, '0')}</span>;
}

const post = (url, data = {}, opts = {}) => router.post(url, data, { preserveScroll: true, ...opts });

function Proofs({ o }) {
    if (!o.bukti.length) return null;
    return (
        <div className="proof">
            {o.bukti.map((b, n) => (
                <a key={b.id} className="sbtn" target="_blank" rel="noreferrer" href={route('orders.bukti.show', [o.id, b.id])}>
                    Bukti #{n + 1} · {b.status}
                </a>
            ))}
        </div>
    );
}

function Actions({ o, asDev, qris }) {
    const [file, setFile] = useState(null);
    const [reject, setReject] = useState(false);
    const [kirim, setKirim] = useState({});
    const [cancel, setCancel] = useState(false);

    if (asDev) {
        return (
            <div>
                <Proofs o={o} />
                {o.status === 'menunggu_konfirmasi' && (
                    <div className="actions mt-3">
                        <button className="sbtn primary" onClick={() => post(route('orders.terima', o.id))}>Terima pembayaran</button>
                        <button className="sbtn danger" onClick={() => setReject(true)}>Tolak</button>
                        <PromptDialog open={reject} onOpenChange={setReject} title="Tolak pembayaran"
                            description="Pembeli akan melihat alasan ini dan bisa upload ulang." label="Alasan penolakan"
                            confirmLabel="Tolak" onSubmit={(alasan) => post(route('orders.tolak', o.id), { alasan })} />
                    </div>
                )}
                {o.status === 'diproses' && (
                    <form className="mt-3" onSubmit={(e) => { e.preventDefault(); post(route('orders.kirim', o.id), { catatan: kirim }); }}>
                        {o.items.map((it) => (
                            <label key={it.id} className="f mt-2"><span>Kode / link / bukti kirim untuk {it.nama}</span>
                                <textarea className="ctl" rows={2} required value={kirim[it.id] ?? ''} onChange={(e) => setKirim({ ...kirim, [it.id]: e.target.value })} />
                            </label>
                        ))}
                        <button className="sbtn primary mt-3">Tandai dikirim</button>
                    </form>
                )}
            </div>
        );
    }

    return (
        <div>
            {['menunggu_pembayaran', 'ditolak'].includes(o.status) && (
                <div className="mt-3">
                    {o.alasan_tolak && <p className="note" style={{ background: 'var(--danger-bg)', borderColor: 'var(--danger-border)', color: 'var(--danger)' }}>Ditolak: {o.alasan_tolak}</p>}
                    {qris ? <img className="qris mt-3" src={qris} alt="QRIS toko" /> : <p className="muted mt-3">QRIS toko belum diatur Dev.</p>}
                    <p className="muted mt-2">Bayar tepat <strong>{rupiah(o.total)}</strong> (sudah termasuk kode unik).</p>
                    {o.upload_sisa > 0 ? (
                        <form className="actions mt-3" onSubmit={(e) => { e.preventDefault(); file && post(route('orders.bukti', o.id), { bukti: file }, { forceFormData: true }); }}>
                            <input className="ctl" style={{ maxWidth: '18rem' }} type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0] ?? null)} />
                            <button className="sbtn primary" disabled={!file}>Kirim bukti ({o.upload_sisa}x sisa)</button>
                        </form>
                    ) : <p className="note">Upload bukti dikunci (maks 3x). Hubungi Dev lewat Contact Dev.</p>}
                    <div className="actions mt-3">
                        <button className="sbtn danger" onClick={() => setCancel(true)}>Batalkan pesanan</button>
                    </div>
                    <PromptDialog open={cancel} onOpenChange={setCancel} title="Batalkan pesanan?" description="Stok dikembalikan dan pesanan tidak bisa dipulihkan."
                        confirmLabel="Ya, batalkan" onSubmit={() => post(route('orders.cancel', o.id))} />
                </div>
            )}
            <Proofs o={o} />
            {o.status === 'dikirim' && (
                <div className="actions mt-3">
                    <button className="sbtn primary" onClick={() => post(route('orders.selesai', o.id))}>Konfirmasi selesai</button>
                    <span className="muted">Otomatis selesai 48 jam setelah dikirim jika tidak ada laporan.</span>
                </div>
            )}
        </div>
    );
}

function Row({ o, i, asDev, qris }) {
    const [open, setOpen] = useState(false);
    const [label, tone] = status[o.status] ?? [o.status, 'neutral'];
    const idx = flow.indexOf(o.status);
    return (
        <div className="row" style={{ '--i': i }} data-open={open ? '' : undefined}>
            <button className="cols row-main" onClick={() => setOpen(!open)} aria-expanded={open}>
                <div><p className="mono">{o.kode}</p><p className="muted">{new Date(o.dibuat).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</p></div>
                <div className="truncate">{asDev ? `@${o.pembeli}` : o.ringkasan}</div>
                <div className="total">{rupiah(o.total)}</div>
                <div>
                    <span className={`badge t-${tone}`}>{label}</span>
                    {o.status === 'menunggu_pembayaran' && o.batas_bayar && <p className="muted mt-1">Sisa <Countdown to={o.batas_bayar} /></p>}
                </div>
                <ChevronDown className="chev" size={18} />
            </button>
            <div className="detail"><div><div className="detail-in">
                {!dead.includes(o.status) && (
                    <div className="steps">
                        {flowLabel.map((l, n) => (
                            <div key={l} className="step" style={{ '--i': n }} data-done={n <= idx ? '' : undefined}>
                                <span className="dot">{n <= idx ? '✓' : n + 1}</span>{l}
                            </div>
                        ))}
                    </div>
                )}
                {o.items.map((it) => (
                    <div key={it.id}>
                        <div className="oline"><span>{it.nama} × {it.jumlah}</span><span>{rupiah(it.harga * it.jumlah)}</span></div>
                        {it.catatan_pembeli && <p className="muted">Data pembeli: {it.catatan_pembeli}</p>}
                        {it.catatan_dev && <p className="note">Dari Dev: <span style={{ whiteSpace: 'pre-wrap' }}>{it.catatan_dev}</span></p>}
                    </div>
                ))}
                <div className="oline"><span>Kode unik</span><span>{o.kode_unik}</span></div>
                <Actions o={o} asDev={asDev} qris={qris} />
                {o.status === 'dalam_sengketa' && <p className="note">{asDev ? 'Ada laporan dari pembeli yang perlu kamu putuskan.' : 'Laporanmu sedang ditinjau Dev.'}</p>}
            </div></div></div>
        </div>
    );
}

export default function Index({ orders, asDev, qris }) {
    const [tab, setTab] = useState('semua');
    const [q, setQ] = useState('');
    const count = (...s) => orders.filter((o) => s.includes(o.status)).length;

    const shown = useMemo(() => orders.filter((o) =>
        (tab === 'semua' || o.status === tab || (tab === 'batal' && dead.includes(o.status))) &&
        o.kode.toLowerCase().includes(q.toLowerCase())), [orders, tab, q]);

    const stats = [
        [asDev ? 'Menunggu bayar' : 'Belum dibayar', count('menunggu_pembayaran'), 'warning', Wallet, 'menunggu_pembayaran'],
        ['Menunggu konfirmasi', count('menunggu_konfirmasi'), 'info', Clock, 'menunggu_konfirmasi'],
        ['Diproses', count('diproses'), 'primary', Truck, 'diproses'],
        ['Selesai', count('selesai'), 'success', CheckCircle2, 'selesai'],
    ];

    return (
        <AuthenticatedLayout>
            <Head title={asDev ? 'Transaksi' : 'Pesanan'} />
            <PageTitle title={asDev ? 'Transaksi' : 'Pesanan'}
                sub={asDev ? 'Semua pesanan yang masuk ke tokomu.' : 'Pantau pembayaran, pengiriman, dan riwayat belanjamu.'} />

            <div className="stat-grid">
                {stats.map(([l, v, t, Icon, key], i) => (
                    <button key={l} className="stat-card" style={{ '--i': i }} data-on={tab === key ? '' : undefined}
                        onClick={() => setTab(tab === key ? 'semua' : key)}>
                        <div><p className="stat-label">{l}</p><p className="stat-value">{v}</p></div>
                        <span className={`ico t-${t}`}><Icon size={22} /></span>
                    </button>
                ))}
            </div>

            <div className="card filter-card">
                <div className="filter-row">
                    <GlassInput size="lg" className="w-72 max-w-full" value={q} onValueChange={setQ}
                        placeholder={asDev ? 'Cari kode pesanan…' : 'Cari kode pesanan…'} aria-label="Cari kode pesanan" start={<Search />} />
                </div>
                <div className="chips">
                    <GlassTabs aria-label="Status pesanan" options={tabs.map(([value, label]) => ({ value, label }))} value={tab} onValueChange={setTab} />
                </div>
            </div>

            <div className="card list-card">
                <div className="list-head">
                    <div><h2 className="list-title">{asDev ? 'Daftar transaksi' : 'Daftar pesanan'}</h2><p className="list-sub">{shown.length} pesanan ditampilkan</p></div>
                </div>
                <div className="tscroll"><div className="cols th"><span>Kode</span><span>{asDev ? 'Pembeli' : 'Item'}</span><span>Total</span><span>Status</span><span /></div>
                {shown.length === 0 ? (
                    <div className="empty"><ReceiptText size={40} strokeWidth={1.4} />Belum ada pesanan di sini.</div>
                ) : (
                    <div key={tab + q}>{shown.map((o, i) => <Row key={o.id} o={o} i={i} asDev={asDev} qris={qris} />)}</div>
                )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
