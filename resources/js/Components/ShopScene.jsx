import { Camera, Gem, Headphones, Heart, Shirt, ShoppingBag, Star, Tag, Truck, Watch } from 'lucide-react';

const items = [Shirt, Watch, Headphones, Camera, Gem];
const orbit = [Tag, Star, Heart, Truck];
const toasts = [
    ['Order #1042 paid', 'Rp 450.000 · Sneakers'],
    ['New listing', 'Vintage film camera'],
    ['Package on its way', 'Arrives tomorrow'],
];

export default function ShopScene() {
    return (
        <div className="scene" aria-hidden="true">
            <div className="scene-ring">
                {orbit.map((Icon, i) => (
                    <span key={i} style={{ '--a': `${i * 90}deg` }}><Icon size={20} /></span>
                ))}
            </div>

            <div className="scene-bag">
                {items.map((Icon, i) => (
                    <span key={i} className="scene-drop" style={{ '--i': i, '--x': `${(i - 2) * 26}px` }}>
                        <Icon size={22} />
                    </span>
                ))}
                <ShoppingBag size={120} strokeWidth={1.2} />
            </div>

            <div className="scene-toasts">
                {toasts.map(([t, s], i) => (
                    <div key={i} className="scene-toast" style={{ '--i': i }}>
                        <b>{t}</b>
                        <small>{s}</small>
                    </div>
                ))}
            </div>
        </div>
    );
}
