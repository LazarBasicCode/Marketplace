import PageTitle from '@/Components/PageTitle';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';

const LABEL = { open: 'Tertaut', waiting: 'Menunggu ditautkan', connecting: 'Menyambungkan…' };

const xsrf = () => decodeURIComponent(document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? '');

export default function Sender() {
    const [wa, setWa] = useState(null);
    const [number, setNumber] = useState('');
    const [code, setCode] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const test = useForm({ number: '', text: 'Tes sender dari website.' });

    useEffect(() => {
        let timer, stopped = false;
        const poll = async () => {
            try {
                const r = await fetch(route('dev.sender.status'), { headers: { Accept: 'application/json' } });
                const data = await r.json();
                if (!stopped) setWa(data);
                if (!stopped && data.status === 'open') setCode('');
            } catch {
                if (!stopped) setWa({ ok: false, error: 'Status tidak bisa dibaca.' });
            }
            if (!stopped) timer = setTimeout(poll, 4000);
        };
        poll();
        return () => { stopped = true; clearTimeout(timer); };
    }, []);

    const pair = async (e) => {
        e.preventDefault();
        setBusy(true); setError(''); setCode('');
        try {
            const r = await fetch(route('dev.sender.pair'), {
                method: 'POST',
                headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-XSRF-TOKEN': xsrf() },
                body: JSON.stringify({ number }),
            });
            const data = await r.json();
            if (data.code) setCode(data.code);
            else setError(data.error || data.message || 'Gagal meminta kode.');
        } catch {
            setError('Gagal meminta kode.');
        }
        setBusy(false);
    };

    return (
        <AuthenticatedLayout>
            <Head title="Sender" />
            <PageTitle title="Sender WhatsApp" sub="Nomor yang mengirim notifikasi pesanan." />
            <div className="stack">
                <div className="card panel">
                    <h3>Status</h3>
                    <p role="status">{!wa ? 'Memeriksa…' : wa.ok ? LABEL[wa.status] : wa.error}{wa?.number && ` (${wa.number})`}</p>
                    {wa?.status === 'open' && (
                        <button type="button" className="sbtn danger mt-3" onClick={() => router.post(route('dev.sender.logout'), {}, { preserveScroll: true })}>Putuskan sender</button>
                    )}
                </div>

                {wa?.stats && (
                    <div className="card panel">
                        <h3>Aktivitas</h3>
                        <p>Aktif {wa.uptime}. Perintah masuk {wa.stats.masuk}, terkirim {wa.stats.keluar}, gagal {wa.stats.gagal}.</p>
                        {wa.logs.length === 0 && <p className="muted mt-3">Belum ada aktivitas. Kirim .menu ke nomor sender dari HP lain.</p>}
                        {wa.logs.map((l, i) => (
                            <p className="muted mt-2" key={l.at + '-' + i}>{new Date(l.at).toLocaleTimeString('id-ID')} · {l.text}</p>
                        ))}
                    </div>
                )}

                {wa?.status === 'waiting' && (
                    <div className="card panel">
                        <h3>Tautkan perangkat</h3>
                        <p className="muted">Di WhatsApp buka Perangkat tertaut, lalu pindai QR atau pilih tautkan dengan nomor telepon.</p>
                        {wa.qr && <img src={wa.qr} alt="QR untuk menautkan WhatsApp" width="240" className="mt-3" />}
                        <form className="actions mt-3" onSubmit={pair}>
                            <input className="ctl" style={{ maxWidth: '16rem' }} inputMode="numeric" placeholder="628xxxxxxxxxx" value={number} onChange={(e) => setNumber(e.target.value)} />
                            <button className="btn btn-primary" disabled={busy || !number}>Minta kode</button>
                        </form>
                        {code && <p className="mt-3" style={{ fontSize: '1.8rem', letterSpacing: '.2em' }}>{code}</p>}
                        {error && <p className="auth-error">{error}</p>}
                    </div>
                )}

                {wa?.status === 'open' && (
                    <form className="card panel form-grid" onSubmit={(e) => { e.preventDefault(); test.post(route('dev.sender.test'), { preserveScroll: true }); }}>
                        <h3 className="span2">Kirim pesan tes</h3>
                        <label className="f span2"><span>Nomor tujuan</span><input className="ctl" value={test.data.number} onChange={(e) => test.setData('number', e.target.value)} /></label>
                        <label className="f span2"><span>Isi pesan</span><textarea className="ctl" rows={3} value={test.data.text} onChange={(e) => test.setData('text', e.target.value)} /></label>
                        <div className="span2"><button className="btn btn-primary" disabled={test.processing || !test.data.number}>Kirim tes</button></div>
                    </form>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
