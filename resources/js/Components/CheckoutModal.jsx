import { DragContent, DragTitle } from '@/Components/DragDialog';
import { rupiah } from '@/Components/format';
import { GlassButton } from '@/Components/liquid-glass/glass-button';
import { GlassDialog, GlassDialogDescription, GlassDialogFooter } from '@/Components/liquid-glass/glass-dialog';
import { notify } from '@/lib/notify';
import { router } from '@inertiajs/react';
import { ImageOff, QrCode, RefreshCw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

function useCountdown(to, onExpire) {
    const [left, setLeft] = useState(() => new Date(to) - Date.now());
    const fired = useRef(false);
    useEffect(() => {
        fired.current = false;
        const tick = () => setLeft(new Date(to) - Date.now());
        tick();
        const t = setInterval(tick, 1000);
        return () => clearInterval(t);
    }, [to]);
    useEffect(() => {
        if (left <= 0 && !fired.current) { fired.current = true; onExpire?.(); }
    }, [left]);
    return Math.max(0, left);
}

// Batas bayar dari server selalu 1 jam sejak pesanan dibuat.
const TOTAL_MS = 60 * 60 * 1000;

const mmss = (ms) => {
    const s = Math.floor(ms / 1000);
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

// QRIS dimuat lewat route Laravel (/media/qris/...), dengan tombol muat ulang bila gagal.
function Qris({ src }) {
    const [tries, setTries] = useState(0);
    const [failed, setFailed] = useState(false);
    useEffect(() => { setFailed(false); setTries(0); }, [src]);
    if (!src) return <div className="qris-box qris-empty"><ImageOff size={28} /><p>QRIS toko belum diatur Dev.</p></div>;
    if (failed) {
        return (
            <div className="qris-box qris-empty">
                <ImageOff size={28} /><p>QRIS gagal dimuat.</p>
                <button type="button" className="sbtn" onClick={() => { setFailed(false); setTries((n) => n + 1); }}><RefreshCw size={14} /> Muat ulang</button>
            </div>
        );
    }
    return <div className="qris-box"><img src={tries ? `${src}?r=${tries}` : src} alt="QRIS toko" onError={() => setFailed(true)} /></div>;
}

// Modal pembayaran: QRIS, batas waktu, dan kirim bukti. Pesanan baru masuk ke halaman Pesanan setelah bukti terkirim.
export default function CheckoutModal({ checkout }) {
    const [last, setLast] = useState(checkout);
    const [file, setFile] = useState(null);
    const [busy, setBusy] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [showQris, setShowQris] = useState(false);
    useEffect(() => { if (checkout) { setLast(checkout); } else { setFile(null); setConfirming(false); } setShowQris(false); }, [checkout?.id]);

    const c = checkout ?? last;
    const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
    useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

    const left = useCountdown(c?.batas_bayar, () => {
        if (!checkout) return;
        notify.error('Waktu pembayaran habis. Pesanan dibatalkan.');
        router.reload({ only: ['checkout', 'cartCount', 'flash'] });
    });
    if (!c) return null;

    const kirim = () => {
        if (!file || busy) return;
        router.post(route('orders.bukti', c.id), { bukti: file }, {
            forceFormData: true, preserveScroll: true,
            onStart: () => setBusy(true), onFinish: () => setBusy(false),
        });
    };
    const batal = () => router.post(route('orders.cancel', c.id), {}, {
        preserveScroll: true, onStart: () => setBusy(true), onFinish: () => setBusy(false),
    });

    return (
        <GlassDialog open={!!checkout} onOpenChange={(o) => { if (!o && !busy) setConfirming(true); }}>
            <DragContent>
                {confirming ? (
                    <>
                        <DragTitle>Batalkan pembayaran?</DragTitle>
                        <GlassDialogDescription>Pesanan {c.kode} dibatalkan dan stok dikembalikan. Kamu bisa membeli lagi kapan saja.</GlassDialogDescription>
                        <GlassDialogFooter>
                            <GlassButton onClick={() => setConfirming(false)} disabled={busy}>Kembali bayar</GlassButton>
                            <GlassButton onClick={batal} disabled={busy}>Ya, batalkan</GlassButton>
                        </GlassDialogFooter>
                    </>
                ) : (
                    <>
                        <DragTitle>Bayar dengan QRIS</DragTitle>
                        <GlassDialogDescription>
                            Pesanan <span className="mono">{c.kode}</span> akan masuk ke halaman Pesanan setelah kamu mengirim bukti bayar.
                        </GlassDialogDescription>

                        <div className="co-timer" data-low={left < 5 * 60 * 1000 ? '' : undefined}>
                            <div className="co-timer-row">
                                <span>Batas waktu bayar</span><strong className="count">{left > 0 ? mmss(left) : 'waktu habis'}</strong>
                            </div>
                            <div className="co-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(left / TOTAL_MS * 100)}>
                                <i style={{ width: `${Math.min(100, (left / TOTAL_MS) * 100)}%` }} />
                            </div>
                        </div>

                        <div className="co-qr">
                            <GlassButton icon={<QrCode />} onClick={() => setShowQris((v) => !v)}>{showQris ? 'Sembunyikan QRIS' : 'Tampilkan QRIS'}</GlassButton>
                        </div>
                        {showQris && <><Qris src={c.qris} />{c.nama_qris && <p className="co-sub">a.n. {c.nama_qris}</p>}</>}

                        <p className="co-total">{rupiah(c.total)}</p>
                        <p className="co-sub">Bayar tepat sesuai angka ini (sudah termasuk kode unik {c.kode_unik}).</p>

                        <ul className="co-items">
                            {c.items.map((it) => <li key={it.id}><span>{it.nama} × {it.jumlah}</span><span>{rupiah(it.harga * it.jumlah)}</span></li>)}
                        </ul>

                        <label className="fld mt-3"><span>Bukti pembayaran (gambar, maks 3 MB)</span>
                            <input className="fld-ctl" type="file" accept="image/*" disabled={busy || left <= 0}
                                onChange={(e) => setFile(e.target.files[0] ?? null)} />
                        </label>
                        {preview && <img className="co-proof" src={preview} alt="Pratinjau bukti bayar" />}

                        <GlassDialogFooter>
                            <GlassButton onClick={() => setConfirming(true)} disabled={busy}>Batalkan</GlassButton>
                            <GlassButton onClick={kirim} disabled={!file || busy || left <= 0}>{busy ? 'Mengirim…' : 'Kirim bukti'}</GlassButton>
                        </GlassDialogFooter>
                    </>
                )}
            </DragContent>
        </GlassDialog>
    );
}
