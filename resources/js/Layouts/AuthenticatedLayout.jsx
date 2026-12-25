import Backdrop from '@/Components/Backdrop';
import CheckoutModal from '@/Components/CheckoutModal';
import { GlassButton } from '@/Components/liquid-glass/glass-button';
import { GlassTabs } from '@/Components/liquid-glass/glass-tabs';
import { GlassToaster } from '@/Components/liquid-glass/glass-toast';
import { notify, toaster } from '@/lib/notify';
import { applyPrefs, fromServer, hasLocalPrefs, setPrefs } from '@/lib/prefs';
import { sfx } from '@/lib/sound';
import { router, usePage } from '@inertiajs/react';
import {
    Database, LayoutDashboard, LogIn, LogOut, MessageCircle, Package, ReceiptText, Send,
    Settings, ShoppingCart, SlidersHorizontal, Store, Users, Wallet,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import './app-inner.css';

// Role: guest (belum login), pembeli, dev (satu-satunya penjual).
// Menu dikelompokkan; garis pemisah hanya di antara kelompok.
function buildMenu(role, cartCount = 0) {
    const main = [
        { value: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard />, href: route('dashboard'), match: 'dashboard' },
        { value: 'shop', label: 'Shop', icon: <Store />, href: route('shop.index'), match: 'shop.*' },
    ];
    const contact = { value: 'contact', label: 'Contact Dev', icon: <MessageCircle />, href: route('contact.index'), match: 'contact.*' };
    if (role === 'guest') return [...main, { ...contact, divided: true }];
    if (role === 'dev') {
        return [
            ...main,
            { value: 'produk', label: 'Kelola Produk', icon: <Package />, href: route('products.index'), match: 'products.*', divided: true },
            { value: 'pesanan', label: 'Transaksi', icon: <Wallet />, href: route('orders.index'), match: 'orders.*' },
            { value: 'akun', label: 'Kelola Akun', icon: <Users />, href: route('accounts.index'), match: 'accounts.*' },
            { value: 'toko', label: 'Pengaturan Toko', icon: <SlidersHorizontal />, href: route('store.edit'), match: 'store.*' },
            { value: 'sender', label: 'Sender', icon: <Send />, href: route('dev.sender'), match: 'dev.*' },
            { value: 'backup', label: 'Backup', icon: <Database />, href: route('backup.index'), match: 'backup.*' },
            { value: 'settings', label: 'Settings', icon: <Settings />, href: route('profile.edit'), match: 'profile.*', divided: true },
            contact,
        ];
    }
    return [
        ...main,
        { value: 'keranjang', label: 'Keranjang', icon: <span className="relative grid"><ShoppingCart />{cartCount > 0 && <i className="cart-dot">{cartCount}</i>}</span>, href: route('cart.index'), match: 'cart.*' },
        { value: 'pesanan', label: 'Pesanan', icon: <ReceiptText />, href: route('orders.index'), match: 'orders.*' },
        { value: 'settings', label: 'Settings', icon: <Settings />, href: route('profile.edit'), match: 'profile.*', divided: true },
        contact,
    ];
}

// Pesan dari server (flash) dan galat validasi tampil sebagai toast kaca.
function Flash() {
    const { flash, errors } = usePage().props;
    useEffect(() => {
        if (flash?.error) notify.error(flash.error);
        else {
            const e = Object.values(errors ?? {})[0];
            if (e) notify.error(String(e));
        }
        if (flash?.status) notify.success(flash.status);
    }, [flash, errors]);
    return null;
}

export default function AuthenticatedLayout({ header, children }) {
    const { user, } = usePage().props.auth;
    const serverPrefs = usePage().props.prefs;
    const cartCount = usePage().props.cartCount ?? 0;
    const checkout = usePage().props.checkout ?? null;
    const hasBackdrop = !!usePage().props.backdrop;
    const menu = buildMenu(user ? user.role : 'guest', cartCount);
    const current = menu.find((m) => m.match && route().current(m.match))?.value ?? null;

    const [value, setValue] = useState(current);
    const [soon, setSoon] = useState(false);
    const timer = useRef();
    useEffect(() => setValue(current), [current]);
    useEffect(() => () => clearTimeout(timer.current), []);

    // Terapkan tema; perangkat baru memakai preferensi dari akun.
    useEffect(() => {
        if (serverPrefs && !hasLocalPrefs()) setPrefs(fromServer(serverPrefs));
        else applyPrefs();
    }, []);

    // Bunyi klik halus untuk kontrol yang bisa ditekan.
    useEffect(() => {
        const on = (e) => e.target.closest?.('button, a.btn, [role=radio], [role=tab], summary, .chip, .sbtn') && sfx.click();
        document.addEventListener('pointerdown', on);
        return () => document.removeEventListener('pointerdown', on);
    }, []);

    // Geser atau klik; pindah halaman setelah lensa berhenti sebentar.
    const choose = (v) => {
        setValue(v);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => {
            const m = menu.find((x) => x.value === v);
            if (m.soon) {
                setSoon(m.label);
                setValue(current);
                setTimeout(() => setSoon(false), 1600);
            } else if (v !== current) router.visit(m.href);
        }, 450);
    };

    const options = menu.map(({ value: v, label, icon, divided }) => ({
        value: v, icon, divided, 'aria-label': label,
        label: v === value ? label : null,
    }));

    return (
        <div className="app" data-bg={hasBackdrop ? '' : undefined}>
            <Backdrop />
            <nav className="topnav" aria-label="Menu utama">
                <GlassTabs size="lg" aria-label="Menu utama" options={options} value={value} onValueChange={choose}
                    className="!bg-white/75 ring-1 ring-black/10 backdrop-blur-md dark:!bg-neutral-950/75 dark:ring-white/15" />
                {user ? (
                    <GlassButton size="lg" icon={<LogOut />} aria-label="Keluar" className="!px-3.5"
                        onClick={() => router.post(route('logout'))} />
                ) : (
                    <GlassButton size="lg" icon={<LogIn />} onClick={() => router.visit(route('login'))}>Masuk</GlassButton>
                )}
                {soon && <p className="soon-note" role="status">{soon} · segera hadir</p>}
            </nav>

            <Flash />
            {user && user.role !== 'dev' && <CheckoutModal checkout={checkout} />}
            <GlassToaster toaster={toaster} side="bottom" align="end" />
            <main className="app-main">
                {header && <div className="app-header">{header}</div>}
                {children}
            </main>
        </div>
    );
}
