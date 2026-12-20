import { Wrench } from 'lucide-react';

export default function Maintenance() {
    return (
        <div className="app" style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', padding: '1.5rem', textAlign: 'center' }}>
            <div className="card panel" style={{ maxWidth: '28rem' }}>
                <span className="ico t-warning" style={{ margin: '0 auto 14px' }}><Wrench size={22} /></span>
                <h1 className="page-title">Sedang perbaikan</h1>
                <p className="page-subtitle mt-2">Toko sedang dalam pemeliharaan. Silakan kembali beberapa saat lagi.</p>
            </div>
        </div>
    );
}
