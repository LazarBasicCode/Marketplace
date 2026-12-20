import { DragContent, DragTitle } from '@/Components/DragDialog';
import { rupiah } from '@/Components/format';
import { GlassButton } from '@/Components/liquid-glass/glass-button';
import { GlassDialog, GlassDialogClose, GlassDialogDescription, GlassDialogFooter } from '@/Components/liquid-glass/glass-dialog';
import { router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

export default function ItemDetail({ item, onClose }) {
    const user = usePage().props.auth.user;
    const [jumlah, setJumlah] = useState(1);
    const [catatan, setCatatan] = useState('');
    useEffect(() => { setJumlah(1); setCatatan(''); }, [item?.id]);

    const habis = item && item.stok < 1;
    const needNote = item?.label_data_pembeli && !catatan.trim() && true;
    const send = (url, data) => router.post(url, data, { preserveScroll: true, onSuccess: onClose });

    return (
        <GlassDialog open={!!item} onOpenChange={(o) => !o && onClose()}>
            <DragContent>
                {item && (
                    <>
                        <DragTitle>{item.nama}</DragTitle>
                        <p className="dlg-price">{rupiah(item.harga)}</p>
                        <p className="dlg-meta">{item.kategori ?? 'Tanpa kategori'} · {item.terjual} terjual · stok {item.stok}</p>
                        <GlassDialogDescription>{item.deskripsi || 'Belum ada deskripsi.'}</GlassDialogDescription>

                        {user?.role === 'pembeli' && !habis && (
                            <div className="fld-grid">
                                <label className="fld"><span>Jumlah</span>
                                    <input className="fld-ctl" type="number" min="1" max={item.stok} value={jumlah}
                                        onChange={(e) => setJumlah(Math.max(1, Math.min(item.stok, Number(e.target.value) || 1)))} />
                                </label>
                                {item.label_data_pembeli && (
                                    <label className="fld span2"><span>{item.label_data_pembeli}{item.wajib_diisi ? ' (wajib)' : ''}</span>
                                        <input className="fld-ctl" value={catatan} onChange={(e) => setCatatan(e.target.value)} />
                                    </label>
                                )}
                            </div>
                        )}

                        <GlassDialogFooter>
                            <GlassDialogClose>Tutup</GlassDialogClose>
                            {!user && <GlassButton onClick={() => router.visit(route('login'))}>Masuk untuk membeli</GlassButton>}
                            {user?.role === 'pembeli' && (habis
                                ? <GlassButton disabled>Stok habis</GlassButton>
                                : <>
                                    <GlassButton onClick={() => send(route('cart.store'), { item_id: item.id, jumlah })}>Keranjang</GlassButton>
                                    <GlassButton disabled={item.wajib_diisi && needNote}
                                        onClick={() => send(route('orders.store'), { items: [{ item_id: item.id, jumlah, catatan }] })}>Beli Sekarang</GlassButton>
                                </>)}
                        </GlassDialogFooter>
                    </>
                )}
            </DragContent>
        </GlassDialog>
    );
}
