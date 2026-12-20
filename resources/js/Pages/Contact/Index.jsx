import PageTitle from '@/Components/PageTitle';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { MessageCircle, Phone } from 'lucide-react';

const faq = [
    ['Bagaimana cara membeli?', 'Masuk, pilih item di Shop, lalu klik Beli Sekarang atau masukkan ke keranjang. Bayar sesuai total ke QRIS toko dan unggah bukti bayar.'],
    ['Kenapa totalnya ada angka tambahan?', 'Itu kode unik (1–999) agar pembayaranmu mudah dicocokkan. Bayar persis sesuai total.'],
    ['Berapa lama pesanan diproses?', 'Setelah pembayaran dikonfirmasi Dev, item dikirim lalu tampil di detail pesananmu.'],
    ['Pembayaran saya ditolak, bagaimana?', 'Buka Pesanan, baca alasannya, lalu unggah bukti baru. Upload bukti maksimal 3 kali; setelah itu laporkan lewat form di bawah.'],
    ['Apakah akan diminta password atau OTP?', 'Tidak pernah. Jangan berikan password atau OTP kepada siapa pun, termasuk Dev.'],
];

export default function Index({ kontak, orders }) {
    const user = usePage().props.auth.user;
    const { data, setData, post, processing, errors, reset } = useForm({ subjek: '', deskripsi: '', order_id: '' });
    const submit = (e) => { e.preventDefault(); post(route('contact.report'), { preserveScroll: true, onSuccess: () => reset() }); };

    return (
        <AuthenticatedLayout>
            <Head title="Contact Dev" />
            <PageTitle title="Contact Dev" sub="Butuh bantuan? Hubungi kami atau kirim laporan." />

            <div className="contact-grid">
                {kontak.wa && <a className="card contact-card" target="_blank" rel="noreferrer" href={`https://wa.me/${kontak.wa.replace(/\D/g, '')}`}>
                    <span className="ico t-success"><Phone size={22} /></span><div><p className="font-semibold">WhatsApp</p><p className="muted">{kontak.wa}</p></div></a>}
                {kontak.discord && <div className="card contact-card">
                    <span className="ico t-primary"><MessageCircle size={22} /></span><div><p className="font-semibold">Discord</p><p className="muted">{kontak.discord}</p></div></div>}
                {!kontak.wa && !kontak.discord && <p className="card panel muted">Kontak Dev belum diatur.</p>}
            </div>

            <div className="card faq list-card">
                <div className="list-head"><h2 className="list-title">Pertanyaan umum</h2></div>
                {faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
            </div>

            {user?.role === 'pembeli' ? (
                <form onSubmit={submit} className="card panel form-grid">
                    <h3 className="span2">Kirim laporan</h3>
                    <label className="f span2"><span>Subjek</span><input className="ctl" value={data.subjek} onChange={(e) => setData('subjek', e.target.value)} required />{errors.subjek && <em>{errors.subjek}</em>}</label>
                    <label className="f span2"><span>Pesanan terkait (opsional)</span>
                        <select className="ctl" value={data.order_id} onChange={(e) => setData('order_id', e.target.value)}>
                            <option value="">Tidak terkait pesanan</option>
                            {orders.map((o) => <option key={o.id} value={o.id}>{o.kode_pesanan}</option>)}
                        </select></label>
                    <label className="f span2"><span>Ceritakan masalahnya</span><textarea className="ctl" rows={4} value={data.deskripsi} onChange={(e) => setData('deskripsi', e.target.value)} required />{errors.deskripsi && <em>{errors.deskripsi}</em>}</label>
                    <div className="span2"><button className="btn btn-primary" disabled={processing}>Kirim laporan</button></div>
                </form>
            ) : !user && (
                <div className="card panel"><p className="muted">Untuk mengirim laporan, <Link href={route('login')} className="link">masuk</Link> dulu.</p></div>
            )}
        </AuthenticatedLayout>
    );
}
