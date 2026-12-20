import PageTitle from '@/Components/PageTitle';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';

function F({ label, error, children, span }) {
    return <label className={`f ${span ? 'span2' : ''}`}><span>{label}</span>{children}{error && <em>{error}</em>}</label>;
}

export default function Edit({ store }) {
    const { data, setData, post, processing, errors } = useForm({
        nama_toko: store.nama_toko ?? '', deskripsi: store.deskripsi ?? '', is_open: store.is_open,
        jam_operasional: store.jam_operasional ?? '', catatan_otomatis: store.catatan_otomatis ?? '',
        kontak_wa: store.kontak_wa ?? '', kontak_discord: store.kontak_discord ?? '', nama_qris: store.nama_qris ?? '', qris: null,
    });
    const submit = (e) => { e.preventDefault(); post(route('store.update'), { forceFormData: true, preserveScroll: true }); };
    const bind = (k) => ({ className: 'ctl', value: data[k], onChange: (e) => setData(k, e.target.value) });

    return (
        <AuthenticatedLayout>
            <Head title="Pengaturan Toko" />
            <PageTitle title="Pengaturan Toko" sub="QRIS, jam buka, dan kontak yang dilihat pembeli." />
            <form onSubmit={submit} className="card panel form-grid">
                <F label="Nama toko" error={errors.nama_toko} span><input {...bind('nama_toko')} required /></F>
                <F label="Deskripsi" error={errors.deskripsi} span><textarea {...bind('deskripsi')} rows={3} /></F>
                <label className="fld-check span2" style={{ color: 'var(--ink)' }}>
                    <input type="checkbox" checked={data.is_open} onChange={(e) => setData('is_open', e.target.checked)} /> Toko buka (pembeli bisa checkout)
                </label>
                <F label="Jam operasional" error={errors.jam_operasional}><input {...bind('jam_operasional')} placeholder="09.00–21.00" /></F>
                <F label="Catatan otomatis untuk pembeli" error={errors.catatan_otomatis}><input {...bind('catatan_otomatis')} /></F>
                <F label="WhatsApp" error={errors.kontak_wa}><input {...bind('kontak_wa')} placeholder="62812xxxxxxx" /></F>
                <F label="Discord" error={errors.kontak_discord}><input {...bind('kontak_discord')} /></F>
                <F label="Atas nama QRIS" error={errors.nama_qris}><input {...bind('nama_qris')} /></F>
                <F label="Gambar QRIS (maks 3 MB)" error={errors.qris}>
                    <input className="ctl" type="file" accept="image/*" onChange={(e) => setData('qris', e.target.files[0] ?? null)} />
                </F>
                {store.qris_url && <div className="span2"><p className="muted mb-2">QRIS saat ini:</p><img className="qris" src={store.qris_url} alt="QRIS" /></div>}
                <div className="span2"><button className="btn btn-primary" disabled={processing}>{processing ? 'Menyimpan…' : 'Simpan'}</button></div>
            </form>
        </AuthenticatedLayout>
    );
}
