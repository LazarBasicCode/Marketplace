import { useForm } from '@inertiajs/react';
import { useState } from 'react';

const TEMPLATE_LABEL = {
    pesanan_baru: 'Pembuka: pesanan baru (ke Dev)',
    diterima: 'Pembuka: pembayaran diterima',
    ditolak: 'Pembuka: pembayaran ditolak',
    dikirim: 'Pembuka: pesanan dikirim',
    penutup: 'Penutup pesan ke pembeli',
    bukti_masuk: 'Bukti bayar masuk (ke Dev)',
};

export default function BotSettings({ bot }) {
    const { data, setData, post, processing, errors } = useForm({
        nama_bot: bot.nama_bot, footer: bot.footer ?? '', nomor_dev: bot.nomor_dev ?? '',
        notif_aktif: bot.notif_aktif, kirim_gambar: bot.kirim_gambar, kirim_audio: bot.kirim_audio,
        balas_perintah: bot.balas_perintah, tolak_telepon: bot.tolak_telepon,
        templates: bot.templates, gambar: null, audio: null, hapus_gambar: false, hapus_audio: false,
    });
    const [fileKey, setFileKey] = useState(0);

    const save = (e) => {
        e.preventDefault();
        post(route('dev.bot.update'), {
            preserveScroll: true, forceFormData: true,
            onSuccess: () => {
                setData((p) => ({ ...p, gambar: null, audio: null, hapus_gambar: false, hapus_audio: false }));
                setFileKey((k) => k + 1);
            },
        });
    };
    const text = (key, label) => (
        <label className="f span2"><span>{label}</span>
            <input className="ctl" value={data[key]} onChange={(e) => setData(key, e.target.value)} />{errors[key] && <em>{errors[key]}</em>}</label>
    );
    const check = (key, label) => (
        <label className="fld-check span2"><input type="checkbox" checked={data[key]} onChange={(e) => setData(key, e.target.checked)} /> {label}</label>
    );

    return (
        <form className="card panel form-grid" onSubmit={save}>
            <h3 className="span2">Bot WhatsApp</h3>
            {check('notif_aktif', 'Kirim notifikasi pesanan lewat WhatsApp')}
            {check('balas_perintah', 'Balas perintah chat (.menu, .produk, .pesanan)')}
            {check('tolak_telepon', 'Tolak telepon masuk otomatis')}
            {text('nama_bot', 'Nama bot (baris pertama pesan)')}
            {text('footer', 'Footer pesan')}
            {text('nomor_dev', 'Nomor Dev untuk pemberitahuan bukti bayar')}

            <label className="f span2"><span>Gambar pesan (JPG atau PNG, maks 5 MB)</span>
                <input key={'g' + fileKey} className="ctl" type="file" accept="image/jpeg,image/png" onChange={(e) => setData('gambar', e.target.files[0] ?? null)} />{errors.gambar && <em>{errors.gambar}</em>}</label>
            {bot.gambar && <img className="bgset-img span2" src={bot.gambar} alt="Gambar pesan saat ini" />}
            {bot.gambar && check('hapus_gambar', 'Hapus gambar')}
            {check('kirim_gambar', 'Sertakan gambar')}

            <label className="f span2"><span>Audio (MP3, M4A, atau OGG, maks 5 MB)</span>
                <input key={'a' + fileKey} className="ctl" type="file" accept=".mp3,.m4a,.ogg" onChange={(e) => setData('audio', e.target.files[0] ?? null)} />{errors.audio && <em>{errors.audio}</em>}</label>
            {bot.audio && <audio className="span2" controls src={bot.audio} />}
            {bot.audio && check('hapus_audio', 'Hapus audio')}
            {check('kirim_audio', 'Kirim audio setelah pesan')}

            <p className="muted span2">Di template, {'{nama}'}, {'{kode}'}, dan {'{total}'} diganti otomatis.</p>
            {Object.entries(TEMPLATE_LABEL).map(([key, label]) => (
                <label className="f span2" key={key}><span>{label}</span>
                    <textarea className="ctl" rows={2} value={data.templates[key]} onChange={(e) => setData('templates', { ...data.templates, [key]: e.target.value })} /></label>
            ))}
            <div className="span2"><button className="btn btn-primary" disabled={processing}>Simpan pengaturan bot</button></div>
        </form>
    );
}
