import PageTitle from '@/Components/PageTitle';
import PromptDialog from '@/Components/PromptDialog';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';
import { DatabaseBackup, Download, Rows3, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';

const COLS = 'minmax(0,2fr) minmax(0,1.2fr) minmax(0,1fr) 6rem 13rem';
const size = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');

export default function Index({ backups, counts, zipOk }) {
    const [restoreFile, setRestoreFile] = useState(null); // nama file tersimpan
    const [upload, setUpload] = useState(null);
    const [removing, setRemoving] = useState(null);
    const [busy, setBusy] = useState(false);
    const totalRows = counts.reduce((a, c) => a + c.rows, 0);

    const create = () => router.post(route('backup.store'), {}, { preserveScroll: true, onStart: () => setBusy(true), onFinish: () => setBusy(false) });
    const restore = (payload) => router.post(route('backup.restore'), payload, { forceFormData: true, preserveScroll: true });

    return (
        <AuthenticatedLayout>
            <Head title="Backup" />
            <PageTitle title="Backup" sub="Cadangkan seluruh data toko ke file ZIP, atau pulihkan dari cadangan.">
                <button className="btn btn-primary" onClick={create} disabled={busy || !zipOk}>{busy ? 'Membuat…' : 'Buat backup'}</button>
            </PageTitle>

            {!zipOk && <p className="note" style={{ background: 'var(--danger-bg)', borderColor: 'var(--danger-border)', color: 'var(--danger)' }}>Ekstensi PHP zip belum aktif. Aktifkan extension=zip di php.ini lalu restart server.</p>}

            <div className="stat-grid">
                <div className="stat-card static" style={{ '--i': 0 }}><div><p className="stat-label">File backup</p><p className="stat-value">{backups.length}</p></div><span className="ico t-primary"><DatabaseBackup size={22} /></span></div>
                <div className="stat-card static" style={{ '--i': 1 }}><div><p className="stat-label">Total baris data</p><p className="stat-value">{totalRows}</p></div><span className="ico t-info"><Rows3 size={22} /></span></div>
            </div>

            <div className="card list-card">
                <div className="list-head"><div><h2 className="list-title">Daftar backup</h2><p className="list-sub">Disimpan di storage/app/backups</p></div></div>
                <div className="tscroll">
                    <div className="cols th" style={{ '--cols': COLS }}><span>File</span><span>Dibuat</span><span>Oleh</span><span>Ukuran</span><span>Aksi</span></div>
                    {backups.length === 0 && <div className="empty">Belum ada backup.</div>}
                    {backups.map((b, i) => (
                        <div key={b.file} className="row" style={{ '--i': i }}>
                            <div className="cols row-main" style={{ '--cols': COLS, cursor: 'default' }}>
                                <div className="mono truncate">{b.file}</div>
                                <div className="muted">{new Date(b.dibuat).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</div>
                                <div>@{b.oleh}</div>
                                <div>{size(b.size)}</div>
                                <div className="actions">
                                    <a className="sbtn" href={route('backup.download', b.file)} aria-label="Unduh"><Download size={14} /></a>
                                    <button className="sbtn" onClick={() => setRestoreFile(b.file)}>Pulihkan</button>
                                    <button className="sbtn danger" onClick={() => setRemoving(b.file)} aria-label="Hapus"><Trash2 size={14} /></button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="card panel">
                <h3>Pulihkan dari file di komputer</h3>
                <div className="actions">
                    <input className="ctl" style={{ maxWidth: '22rem' }} type="file" accept=".zip" onChange={(e) => setUpload(e.target.files[0] ?? null)} />
                    <button className="sbtn" disabled={!upload} onClick={() => setRestoreFile('__upload__')}><Upload size={14} /> Pulihkan dari file ini</button>
                </div>
                <p className="muted mt-3">Memulihkan menimpa seluruh data saat ini dengan isi backup. Buat backup baru dulu kalau ragu.</p>
            </div>

            <div className="card list-card">
                <div className="list-head"><h2 className="list-title">Data saat ini</h2></div>
                <div className="tscroll">
                    {counts.map((c) => <div key={c.table} className="oline" style={{ padding: '10px 24px' }}><span>{c.label}</span><span className="mono">{c.rows}</span></div>)}
                </div>
            </div>

            <PromptDialog open={!!restoreFile} onOpenChange={(o) => !o && setRestoreFile(null)} title="Pulihkan data?"
                description="Semua data saat ini akan DITIMPA dengan isi backup. Ketik PULIHKAN untuk melanjutkan." label="Ketik PULIHKAN" expect="PULIHKAN" confirmLabel="Pulihkan"
                onSubmit={(confirm) => restore(restoreFile === '__upload__' ? { file: upload, confirm } : { stored: restoreFile, confirm })} />
            <PromptDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)} title="Hapus backup?" description={removing ?? ''} confirmLabel="Hapus"
                onSubmit={() => router.delete(route('backup.destroy', removing), { preserveScroll: true })} />
        </AuthenticatedLayout>
    );
}
