import FluxLines from '@/Components/FluxLines';
import ShopScene from '@/Components/ShopScene';
import { GlassCard } from '@/Components/liquid-glass/glass-card';
import { applyPrefs, usePrefs } from '@/lib/prefs';
import { useEffect } from 'react';
import './auth.css';

// side = sisi tempat kartu berada: 'right' untuk login, 'left' untuk register.
// Warna aksen tema (versi gelap) → warna garis FluxLines dan aksen halaman masuk/daftar.
const ACCENT = { blue: '#7b93ec', purple: '#b08cf5', green: '#3ddc84', red: '#f0685f', pink: '#f472b6', orange: '#f59e42' };
const mix = (hex, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + 255 * t).toString(16).padStart(2, '0')).join('');

export default function GuestLayout({ children, heading, subheading, side = 'right' }) {
    const accent = ACCENT[usePrefs().accent] ?? ACCENT.blue;
    // Halaman masuk/daftar selalu gelap; tema pilihan dipulihkan saat keluar dari halaman ini.
    useEffect(() => {
        document.documentElement.classList.add('dark');
        return () => applyPrefs();
    }, []);
    return (
        <div className={`auth dark auth-${side}`} style={{ '--accent': accent }}>
            <div className="auth-bg">
                <FluxLines colors={[mix(accent, 0.3), mix(accent, 0.6), mix(accent, 0.3)]} glow={3.4} shimmer={2} lineWidth={1.3} />
            </div>
            <ShopScene />
            <main className="auth-card">
                <GlassCard live className="border border-[color:color-mix(in_srgb,var(--accent)_45%,transparent)] p-8 text-white shadow-2xl">
                    {heading && (
                        <header>
                            <h1 aria-label={heading}>
                                {heading.split(' ').map((w, i) => (
                                    <span key={i} className="word" aria-hidden="true">
                                        <span style={{ '--i': i }}>{w}</span>
                                    </span>
                                ))}
                            </h1>
                            {subheading && <p>{subheading}</p>}
                        </header>
                    )}
                    <div className="auth-body">{children}</div>
                </GlassCard>
            </main>
        </div>
    );
}
