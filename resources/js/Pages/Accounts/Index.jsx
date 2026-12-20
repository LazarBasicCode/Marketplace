import PageTitle from '@/Components/PageTitle';
import PromptDialog from '@/Components/PromptDialog';
import { GlassInput } from '@/Components/liquid-glass/glass-input';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const COLS = 'minmax(0,1.5fr) minmax(0,1.4fr) 6rem 6rem 8rem 9rem';

export default function Index({ users, q: initial }) {
    const [q, setQ] = useState(initial ?? '');
    const [target, setTarget] = useState(null);
    const first = useRef(true);

    useEffect(() => {
        if (first.current) { first.current = false; return; }
        const t = setTimeout(() => router.get(route('accounts.index'), { q }, { preserveState: true, replace: true }), 350);
        return () => clearTimeout(t);
    }, [q]);

    return (
        <AuthenticatedLayout>
            <Head title="Kelola Akun" />
            <PageTitle title="Kelola Akun" sub={`${users.length} akun ditampilkan`} />
            <div className="card filter-card">
                <div className="filter-row">
                    <GlassInput size="lg" className="w-80 max-w-full" value={q} onValueChange={setQ} placeholder="Cari nama, username, email…" aria-label="Cari akun" start={<Search />} />
                </div>
            </div>

            <div className="card list-card"><div className="tscroll">
                <div className="cols th" style={{ '--cols': COLS }}><span>Nama</span><span>Email</span><span>Role</span><span>Pesanan</span><span>Status</span><span>Aksi</span></div>
                {users.map((u, i) => (
                    <div key={u.id} className="row" style={{ '--i': i }}>
                        <div className="cols row-main" style={{ '--cols': COLS, cursor: 'default' }}>
                            <div><p className="mono">{u.nama}</p><p className="muted">@{u.username}</p></div>
                            <div className="truncate">{u.email}</div>
                            <div><span className={`badge ${u.role === 'dev' ? 't-primary' : 't-neutral'}`}>{u.role}</span></div>
                            <div>{u.pesanan}</div>
                            <div><span className={`badge ${u.status === 'aktif' ? 't-success' : 't-danger'}`} title={u.alasan ?? ''}>{u.status === 'aktif' ? 'Aktif' : 'Blacklist'}</span></div>
                            <div>
                                {u.role !== 'dev' && (u.status === 'aktif'
                                    ? <button className="sbtn danger" onClick={() => setTarget(u)}>Blacklist</button>
                                    : <button className="sbtn" onClick={() => router.post(route('accounts.unblacklist', u.id), {}, { preserveScroll: true })}>Aktifkan</button>)}
                            </div>
                        </div>
                    </div>
                ))}
            </div></div>

            <PromptDialog open={!!target} onOpenChange={(o) => !o && setTarget(null)} title={`Blacklist @${target?.username ?? ''}`}
                description="Akun tidak akan bisa login atau bertransaksi." label="Alasan" confirmLabel="Blacklist"
                onSubmit={(alasan) => router.post(route('accounts.blacklist', target.id), { alasan }, { preserveScroll: true })} />
        </AuthenticatedLayout>
    );
}
