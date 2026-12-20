import { DragContent, DragTitle } from '@/Components/DragDialog';
import { GlassButton } from '@/Components/liquid-glass/glass-button';
import { GlassDialog, GlassDialogClose, GlassDialogDescription, GlassDialogFooter } from '@/Components/liquid-glass/glass-dialog';
import { GlassInput } from '@/Components/liquid-glass/glass-input';
import { useForm } from '@inertiajs/react';

function Field({ label, error, children }) {
    return <label className="fld"><span>{label}</span>{children}{error && <em>{error}</em>}</label>;
}

// Tambah item, atau ubah item jika `item` diberikan. Pasang dengan key={item?.id} agar form ter-reset.
export default function AddItemDialog({ open, onOpenChange, categories, item }) {
    const edit = !!item;
    const { data, setData, post, transform, processing, errors, reset, clearErrors } = useForm({
        nama: item?.nama ?? '', category_id: item?.category_id ?? '', harga: item?.harga ?? '', stok: item?.stok ?? '',
        deskripsi: item?.deskripsi ?? '', label_data_pembeli: item?.label_data_pembeli ?? '',
        wajib_diisi: item?.wajib_diisi ?? false, status: item?.status ?? 'aktif', foto: null,
    });

    const submit = (e) => {
        e.preventDefault();
        const opts = { forceFormData: true, preserveScroll: true, onSuccess: () => { if (!edit) reset(); onOpenChange(false); } };
        if (edit) {
            transform((d) => ({ ...d, _method: 'put' }));
            post(route('items.update', item.id), opts);
        } else {
            transform((d) => d);
            post(route('items.store'), opts);
        }
    };
    const close = (o) => { if (!o) clearErrors(); onOpenChange(o); };

    return (
        <GlassDialog open={open} onOpenChange={close}>
            <DragContent className="w-[min(34rem,calc(100vw-2rem))] overflow-y-auto">
                <DragTitle>{edit ? 'Ubah item' : 'Tambah item'}</DragTitle>
                <GlassDialogDescription>{edit ? 'Perubahan langsung tampil di Shop.' : 'Item baru langsung tampil di Shop jika statusnya aktif.'}</GlassDialogDescription>

                <form id="add-item" onSubmit={submit} className="fld-grid">
                    <div className="span2"><Field label="Nama item" error={errors.nama}>
                        <GlassInput className="w-full" value={data.nama} onValueChange={(v) => setData('nama', v)} placeholder="Contoh: Voucher Google Play 100K" required />
                    </Field></div>
                    <Field label="Kategori" error={errors.category_id}>
                        <select className="fld-ctl" value={data.category_id ?? ''} onChange={(e) => setData('category_id', e.target.value)}>
                            <option value="">Tanpa kategori</option>
                            {categories.map((c) => <option key={c.id} value={c.id}>{c.nama}</option>)}
                        </select>
                    </Field>
                    <Field label="Status" error={errors.status}>
                        <select className="fld-ctl" value={data.status} onChange={(e) => setData('status', e.target.value)}>
                            <option value="aktif">Aktif</option>
                            <option value="disembunyikan">Disembunyikan</option>
                        </select>
                    </Field>
                    <Field label="Harga (Rp)" error={errors.harga}>
                        <GlassInput className="w-full" type="number" min="0" value={String(data.harga)} onValueChange={(v) => setData('harga', v)} required />
                    </Field>
                    <Field label="Stok" error={errors.stok}>
                        <GlassInput className="w-full" type="number" min="0" value={String(data.stok)} onValueChange={(v) => setData('stok', v)} required />
                    </Field>
                    <div className="span2"><Field label="Deskripsi" error={errors.deskripsi}>
                        <textarea className="fld-ctl" rows={3} value={data.deskripsi ?? ''} onChange={(e) => setData('deskripsi', e.target.value)} />
                    </Field></div>
                    <div className="span2"><Field label="Data yang diminta dari pembeli (opsional)" error={errors.label_data_pembeli}>
                        <GlassInput className="w-full" value={data.label_data_pembeli ?? ''} onValueChange={(v) => setData('label_data_pembeli', v)} placeholder="Contoh: ID Game & Server" />
                    </Field></div>
                    <label className="fld-check span2">
                        <input type="checkbox" checked={data.wajib_diisi} onChange={(e) => setData('wajib_diisi', e.target.checked)} />
                        Pembeli wajib mengisi data tersebut
                    </label>
                    <div className="span2"><Field label={edit ? 'Ganti foto (opsional)' : 'Foto (opsional, maks 2 MB)'} error={errors.foto}>
                        <input className="fld-ctl" type="file" accept="image/*" onChange={(e) => setData('foto', e.target.files[0] ?? null)} />
                    </Field></div>
                </form>

                <GlassDialogFooter>
                    <GlassDialogClose>Batal</GlassDialogClose>
                    <GlassButton type="submit" form="add-item" disabled={processing}>{processing ? 'Menyimpan…' : 'Simpan item'}</GlassButton>
                </GlassDialogFooter>
            </DragContent>
        </GlassDialog>
    );
}
