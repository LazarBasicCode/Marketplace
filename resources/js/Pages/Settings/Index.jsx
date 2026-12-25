import BotSettings from '@/Components/BotSettings';
import PageTitle from '@/Components/PageTitle';
import PromptDialog from '@/Components/PromptDialog';
import { GlassTabs } from '@/Components/liquid-glass/glass-tabs';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { getPrefs, resetPrefs, setPrefs, toServer, usePrefs } from '@/lib/prefs';
import { sfx } from '@/lib/sound';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Bell, Laptop, Moon, Palette, ShieldCheck, Sun, User, Globe, Bot } from 'lucide-react';
import { useState } from 'react';

const MAX_LAGU_DETIK = 300;

// Cek durasi di browser sebelum diunggah (server membatasi ukuran berkas 12 MB).
const durasi = (file) => new Promise((ok, no) => {
    const url = URL.createObjectURL(file);
    const a = new Audio();
    a.preload = 'metadata';
    a.onloadedmetadata = () => { URL.revokeObjectURL(url); ok(a.duration); };
    a.onerror = () => { URL.revokeObjectURL(url); no(new Error('Berkas audio tidak bisa dibaca.')); };
    a.src = url;
});

function Toggle({ checked, onChange, label, hint }) {
    return (
        <label className="toggle">
            <div><p className="font-semibold">{label}</p>{hint && <p className="muted">{hint}</p>}</div>
            <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
            <i aria-hidden="true" />
        </label>
    );
}

function Choice({ value, options, onChange }) {
    return (
        <div className="chips" style={{ flexWrap: 'wrap' }}>
            {options.map(([v, label, Icon]) => (
                <button type="button" key={v} className="chip" data-on={value === v ? '' : undefined} onClick={() => onChange(v)}>
                    {Icon && <Icon size={14} style={{ display: 'inline', marginRight: 6, verticalAlign: '-2px' }} />}{label}
                </button>
            ))}
        </div>
    );
}

function Row({ title, hint, children }) {
    return <div className="srow"><div><p className="font-semibold">{title}</p>{hint && <p className="muted">{hint}</p>}</div><div>{children}</div></div>;
}

const accents = [['blue', '#7b93ec'], ['purple', '#b08cf5'], ['green', '#3ddc84'], ['red', '#f0685f'], ['pink', '#f472b6'], ['orange', '#f59e42']];

function Profile({ account }) {
    const { data, setData, patch, processing, errors } = useForm({ ...Object.fromEntries(Object.entries(account).map(([k, v]) => [k, v ?? ''])) });
    const f = (k, label, type = 'text') => (
        <label className="f"><span>{label}</span>
            <input className="ctl" type={type} value={data[k]} onChange={(e) => setData(k, e.target.value)} />{errors[k] && <em>{errors[k]}</em>}</label>
    );
    return (
        <form className="card panel form-grid" onSubmit={(e) => { e.preventDefault(); patch(route('settings.profile'), { preserveScroll: true }); }}>
            <h3 className="span2">Profil</h3>
            {f('nama', 'Nama')}{f('username', 'Username')}
            <div className="span2">{f('email', 'Email', 'email')}</div>
            {f('no_wa', 'No. WhatsApp')}{f('discord', 'Discord')}{f('ig', 'Instagram')}{f('tiktok', 'TikTok')}
            <div className="span2"><button className="btn btn-primary" disabled={processing}>Simpan profil</button></div>
        </form>
    );
}

function Appearance({ synced }) {
    const p = usePrefs();
    const set = (patch) => { setPrefs(patch); synced(); };
    return (
        <div className="card panel">
            <h3>Tampilan</h3>
            <Row title="Mode" hint="Terang, gelap, atau ikut pengaturan perangkat.">
                <Choice value={p.mode} onChange={(mode) => set({ mode })} options={[['light', 'Terang', Sun], ['dark', 'Gelap', Moon], ['system', 'Ikut sistem', Laptop]]} />
            </Row>
            <Row title="Warna tema" hint="Warna aksen tombol dan penanda.">
                <div className="swatches">
                    {accents.map(([k, c]) => <button type="button" key={k} className="swatch" style={{ '--c': c }} data-on={p.accent === k ? '' : undefined} aria-label={k} onClick={() => set({ accent: k })} />)}
                </div>
            </Row>
            <Row title="Ukuran teks"><Choice value={p.font} onChange={(font) => set({ font })} options={[['small', 'Kecil'], ['normal', 'Normal'], ['large', 'Besar']]} /></Row>
            <Row title="Tampilan produk"><Choice value={p.layout} onChange={(layout) => set({ layout })} options={[['grid', 'Grid'], ['list', 'Daftar']]} /></Row>
            <Row title="Sudut tombol"><Choice value={p.corner} onChange={(corner) => set({ corner })} options={[['rounded', 'Bulat'], ['square', 'Kotak']]} /></Row>
            <Toggle label="Animasi" hint="Matikan jika perangkat terasa berat." checked={p.motion} onChange={(motion) => set({ motion })} />
            <Toggle label="Efek suara" hint="Bunyi klik, dialog, dan notifikasi." checked={p.sound} onChange={(sound) => { setPrefs({ sound }); if (sound) setTimeout(sfx.success, 50); }} />
            {p.sound && (
                <Row title="Volume">
                    <input type="range" min="0" max="1" step="0.05" value={p.volume} onChange={(e) => setPrefs({ volume: Number(e.target.value) })} onPointerUp={sfx.click} />
                </Row>
            )}
            <button type="button" className="sbtn mt-4" onClick={() => { resetPrefs(); synced(); }}>Reset tampilan</button>
        </div>
    );
}

function Notifications({ prefs }) {
    const [v, setV] = useState({ notif_pesanan: !!prefs.notif_pesanan, notif_pembayaran: !!prefs.notif_pembayaran, notif_promo: !!prefs.notif_promo });
    const set = (k, val) => { setV({ ...v, [k]: val }); router.patch(route('settings.prefs'), { [k]: val }, { preserveScroll: true, preserveState: true, only: ['prefs'] }); };
    return (
        <div className="card panel">
            <h3>Notifikasi</h3>
            <Toggle label="Status pesanan" hint="Pesanan diproses, dikirim, selesai." checked={v.notif_pesanan} onChange={(x) => set('notif_pesanan', x)} />
            <Toggle label="Pembayaran" hint="Pembayaran diterima atau ditolak." checked={v.notif_pembayaran} onChange={(x) => set('notif_pembayaran', x)} />
            <Toggle label="Promo dan pengumuman" checked={v.notif_promo} onChange={(x) => set('notif_promo', x)} />
            <p className="muted mt-3">Pengaturan ini disimpan di akunmu.</p>
        </div>
    );
}

function Security({ sessions }) {
    const pw = useForm({ current_password: '', password: '', password_confirmation: '' });
    const out = useForm({ current_password: '' });
    const [del, setDel] = useState(false);
    return (
        <>
            <form className="card panel form-grid" onSubmit={(e) => { e.preventDefault(); pw.put(route('settings.password'), { preserveScroll: true, onSuccess: () => pw.reset() }); }}>
                <h3 className="span2">Ganti password</h3>
                <label className="f span2"><span>Password saat ini</span><input className="ctl" type="password" autoComplete="current-password" value={pw.data.current_password} onChange={(e) => pw.setData('current_password', e.target.value)} />{pw.errors.current_password && <em>{pw.errors.current_password}</em>}</label>
                <label className="f"><span>Password baru</span><input className="ctl" type="password" autoComplete="new-password" value={pw.data.password} onChange={(e) => pw.setData('password', e.target.value)} />{pw.errors.password && <em>{pw.errors.password}</em>}</label>
                <label className="f"><span>Ulangi password baru</span><input className="ctl" type="password" autoComplete="new-password" value={pw.data.password_confirmation} onChange={(e) => pw.setData('password_confirmation', e.target.value)} /></label>
                <div className="span2"><button className="btn btn-primary" disabled={pw.processing}>Ganti password</button></div>
            </form>

            <form className="card panel" onSubmit={(e) => { e.preventDefault(); out.post(route('settings.sessions'), { preserveScroll: true, onSuccess: () => out.reset() }); }}>
                <h3>Perangkat</h3>
                <p className="muted">Ada {sessions} sesi aktif di akunmu. Keluarkan semua perangkat lain jika kamu curiga akunmu dipakai orang.</p>
                <div className="actions mt-3">
                    <input className="ctl" style={{ maxWidth: '16rem' }} type="password" placeholder="Password saat ini" value={out.data.current_password} onChange={(e) => out.setData('current_password', e.target.value)} />
                    <button className="sbtn" disabled={out.processing || !out.data.current_password}>Keluar dari perangkat lain</button>
                </div>
                {out.errors.current_password && <p className="auth-error">{out.errors.current_password}</p>}
            </form>

            <div className="card panel">
                <h3>Hapus akun</h3>
                <p className="muted">Akun dan datanya dihapus permanen. Riwayat pesanan ikut terhapus.</p>
                <button className="sbtn danger mt-3" onClick={() => setDel(true)}>Hapus akun saya</button>
                <PromptDialog open={del} onOpenChange={setDel} title="Hapus akun?" description="Tindakan ini tidak bisa dibatalkan. Masukkan passwordmu."
                    label="Password" confirmLabel="Hapus akun" onSubmit={(password) => router.delete(route('profile.destroy'), { data: { password } })} />
            </div>
        </>
    );
}

const BEAT_WARNA = [
    ['Putih', '#ffffff'], ['Biru', '#7b93ec'], ['Ungu', '#b08cf5'], ['Pink', '#f472b6'], ['Merah', '#f0685f'],
    ['Oranye', '#f59e42'], ['Kuning', '#ffd84d'], ['Hijau', '#3ddc84'], ['Cyan', '#22d3ee'], ['Hitam', '#000000'],
];

function Website({ tools }) {
    const bg = tools.background;
    const { data, setData, post, processing } = useForm({
        maintenance: tools.maintenance, ...tools.announcement,
        background: null, lagu: null, hapus_background: false, hapus_lagu: false, bg_beat: bg.beat, beat_warna: bg.beat_warna ?? '',
    });
    const [fileKey, setFileKey] = useState(0);
    const [laguErr, setLaguErr] = useState('');
    const [preview, setPreview] = useState(null);
    const pickBg = (f) => { setData('background', f); setPreview(f ? URL.createObjectURL(f) : null); if (f) setData('hapus_background', false); };
    const pickLagu = async (f) => {
        setLaguErr('');
        if (!f) return setData('lagu', null);
        try {
            const d = await durasi(f);
            if (d > MAX_LAGU_DETIK) { setLaguErr(`Lagu terlalu panjang (${Math.floor(d / 60)}:${String(Math.round(d % 60)).padStart(2, '0')}). Maksimal 5 menit.`); setFileKey((k) => k + 1); return setData('lagu', null); }
        } catch (e) { setLaguErr(e.message); setFileKey((k) => k + 1); return setData('lagu', null); }
        setData((p) => ({ ...p, lagu: f, hapus_lagu: false }));
    };
    const save = (e) => {
        e.preventDefault();
        post(route('settings.website'), {
            preserveScroll: true, forceFormData: true,
            onSuccess: () => { setData((p) => ({ ...p, background: null, lagu: null, hapus_background: false, hapus_lagu: false })); setPreview(null); setFileKey((k) => k + 1); },
        });
    };
    return (
        <form className="card panel form-grid" onSubmit={save}>
            <h3 className="span2">Website</h3>
            <div className="span2 bgset">
                <p className="font-semibold">Latar halaman</p>
                <p className="muted">Gambar dan lagu tampil untuk semua pengunjung. Beat lagu bergerak di bawah navbar, tetap di belakang konten.</p>
                <label className="f mt-3"><span>Gambar latar (JPG, PNG, WebP, maks 5 MB)</span>
                    <input key={'bg' + fileKey} className="ctl" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => pickBg(e.target.files[0] ?? null)} /></label>
                {(preview || (bg.image && !data.hapus_background)) && <img className="bgset-img" src={preview ?? bg.image} alt="Gambar latar saat ini" />}
                {bg.image && !preview && <label className="fld-check mt-2"><input type="checkbox" checked={data.hapus_background} onChange={(e) => setData('hapus_background', e.target.checked)} /> Hapus gambar latar</label>}

                <label className="f mt-3"><span>Lagu latar (MP3, WAV, OGG, M4A, maks 5 menit, diputar berulang)</span>
                    <input key={'lg' + fileKey} className="ctl" type="file" accept="audio/*" onChange={(e) => pickLagu(e.target.files[0] ?? null)} /></label>
                {laguErr && <p className="auth-error">{laguErr}</p>}
                {data.lagu && <p className="muted mt-2">Dipilih: {data.lagu.name}</p>}
                {bg.lagu && !data.lagu && <>
                    <p className="muted mt-2">Lagu saat ini: {bg.lagu_nama || 'tanpa nama'}</p>
                    <label className="fld-check mt-2"><input type="checkbox" checked={data.hapus_lagu} onChange={(e) => setData('hapus_lagu', e.target.checked)} /> Hapus lagu</label>
                </>}
                <div className="mt-3"><Toggle label="Efek beat" hint="Batang visualizer bergerak mengikuti beat lagu." checked={data.bg_beat} onChange={(v) => setData('bg_beat', v)} /></div>
                {data.bg_beat && (
                    <div className="mt-3">
                        <p className="font-semibold">Warna beat</p>
                        <p className="muted">Hanya Dev yang bisa mengubahnya. "Otomatis" mengikuti mode terang/gelap pengunjung.</p>
                        <div className="swatches mt-2" role="radiogroup" aria-label="Warna beat">
                            <button type="button" role="radio" aria-checked={!data.beat_warna} className="swatch swatch-auto" data-on={!data.beat_warna ? '' : undefined}
                                onClick={() => setData('beat_warna', '')}>Otomatis</button>
                            {BEAT_WARNA.map(([nama, hex]) => (
                                <button key={hex} type="button" role="radio" aria-checked={data.beat_warna === hex} aria-label={nama} title={nama}
                                    className="swatch" style={{ '--c': hex }} data-on={data.beat_warna === hex ? '' : undefined}
                                    onClick={() => setData('beat_warna', hex)} />
                            ))}
                            <label className="swatch swatch-custom" title="Warna sendiri" data-on={data.beat_warna && !BEAT_WARNA.some(([, h]) => h === data.beat_warna) ? '' : undefined}
                                style={{ '--c': data.beat_warna || '#7b93ec' }}>
                                <input type="color" value={data.beat_warna || '#7b93ec'} onChange={(e) => setData('beat_warna', e.target.value)} aria-label="Warna sendiri" />
                                <span>Kustom</span>
                            </label>
                        </div>
                        <div className="beat-preview mt-2" style={{ '--c': data.beat_warna || 'var(--ink)' }} aria-hidden />
                    </div>
                )}
                <p className="muted mt-2">Browser memutar musik setelah pengunjung menyentuh halaman sekali; mereka bisa mematikannya lewat tombol suara di pojok kiri bawah.</p>
            </div>
            <div className="span2"><Toggle label="Mode perbaikan" hint="Pengunjung dan pembeli melihat halaman perbaikan. Hanya Dev yang bisa masuk." checked={data.maintenance} onChange={(v) => setData('maintenance', v)} /></div>
            <label className="f span2"><span>Judul pengumuman</span><input className="ctl" value={data.judul} onChange={(e) => setData('judul', e.target.value)} placeholder="Kosongkan untuk menonaktifkan" /></label>
            <label className="f span2"><span>Isi pengumuman</span><textarea className="ctl" rows={3} value={data.isi} onChange={(e) => setData('isi', e.target.value)} /></label>
            <div className="span2"><Toggle label="Tampilkan pengumuman" checked={data.aktif} onChange={(v) => setData('aktif', v)} /></div>
            <div className="span2 actions">
                <button className="btn btn-primary" disabled={processing}>Simpan</button>
                <Link href={route('store.edit')} className="link">Pengaturan toko (QRIS, jam buka, kontak)</Link>
            </div>
        </form>
    );
}

export default function Index({ account, devTools, bot, sessions }) {
    const serverPrefs = usePage().props.prefs ?? {};
    const [tab, setTab] = useState('profil');
    // Simpan preferensi tampilan ke akun (tabel user_settings) setelah perubahan lokal diterapkan.
    const sync = () => setTimeout(() => router.patch(route('settings.prefs'), toServer(getPrefs()), { preserveScroll: true, preserveState: true, only: ['prefs'] }), 0);
    const tabs = [
        { value: 'profil', label: 'Profil', icon: <User /> },
        { value: 'tampilan', label: 'Tampilan', icon: <Palette /> },
        { value: 'notif', label: 'Notifikasi', icon: <Bell /> },
        { value: 'aman', label: 'Keamanan', icon: <ShieldCheck /> },
        ...(devTools ? [{ value: 'web', label: 'Website', icon: <Globe /> }, { value: 'bot', label: 'Bot WA', icon: <Bot /> }] : []),
    ];
    return (
        <AuthenticatedLayout>
            <Head title="Settings" />
            <PageTitle title="Settings" sub="Atur profil, tampilan, notifikasi, dan keamanan akunmu." />
            <div className="chips"><GlassTabs aria-label="Bagian pengaturan" options={tabs} value={tab} onValueChange={setTab} /></div>
            <div className="stack" key={tab}>
                {tab === 'profil' && <Profile account={account} />}
                {tab === 'tampilan' && <Appearance synced={sync} />}
                {tab === 'notif' && <Notifications prefs={serverPrefs} />}
                {tab === 'aman' && <Security sessions={sessions} />}
                {tab === 'web' && devTools && <Website tools={devTools} />}
                {tab === 'bot' && bot && <BotSettings bot={bot} />}
            </div>
        </AuthenticatedLayout>
    );
}
