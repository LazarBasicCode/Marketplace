import { rupiah } from '@/Components/format';
import { Tag } from 'lucide-react';

const tones = ['primary', 'info', 'success', 'warning'];
const toneOf = (s = '') => tones[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % tones.length];

export function stock(s) {
    if (s === 0) return ['Habis', 'danger'];
    if (s <= 5) return [`Sisa ${s}`, 'warning'];
    return ['Tersedia', 'success'];
}

export default function ItemCard({ item, i = 0, onOpen }) {
    const [label, tone] = stock(item.stok);
    return (
        <article className="pcard" style={{ '--i': i }} role="button" tabIndex={0} aria-label={item.nama}
            onClick={() => onOpen(item)} onKeyDown={(e) => e.key === 'Enter' && onOpen(item)}>
            <div className="pc-top">
                <span className={`ico t-${toneOf(item.kategori)}`}><Tag size={20} /></span>
                <p className="font-semibold">{item.kategori ?? 'Tanpa kategori'}</p>
                <span className={`badge t-${tone}`}>{label}</span>
            </div>
            <h3>{item.nama}</h3>
            <div className="pc-bottom">
                <span className="price">{rupiah(item.harga)}</span>
                <span className="muted">{item.terjual} terjual</span>
            </div>
        </article>
    );
}
