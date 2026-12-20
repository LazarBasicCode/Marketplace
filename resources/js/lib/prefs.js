import { useSyncExternalStore } from 'react';

// Preferensi tampilan per perangkat (localStorage). Untuk akun yang login, Settings juga menyimpannya ke server.
const KEY = 'istore.prefs';
export const DEFAULTS = { mode: 'system', accent: 'blue', font: 'normal', layout: 'grid', corner: 'rounded', motion: true, sound: true, volume: 0.6 };

const load = () => {
    try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEFAULTS }; }
};
let state = typeof localStorage === 'undefined' ? { ...DEFAULTS } : load();
const subs = new Set();

export const getPrefs = () => state;
export const hasLocalPrefs = () => { try { return localStorage.getItem(KEY) !== null; } catch { return false; } };

export function applyPrefs() {
    const r = document.documentElement;
    const dark = state.mode === 'dark' || (state.mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    r.classList.toggle('dark', dark);
    r.dataset.theme = dark ? 'dark' : 'light';
    r.dataset.accent = state.accent;
    r.dataset.font = state.font;
    r.dataset.corner = state.corner;
    r.dataset.motion = state.motion ? 'on' : 'off';
    r.style.colorScheme = dark ? 'dark' : 'light';
}

export function setPrefs(patch) {
    state = { ...state, ...patch };
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* penyimpanan penuh/diblokir */ }
    applyPrefs();
    subs.forEach((f) => f());
}
export const resetPrefs = () => setPrefs(DEFAULTS);

export function usePrefs() {
    return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, getPrefs, getPrefs);
}

// Pemetaan ke kolom tabel user_settings.
export const toServer = (p) => ({
    theme_mode: p.mode, accent_color: p.accent, font_size: p.font, product_layout: p.layout,
    button_style: p.corner, animations_enabled: p.motion,
});
export const fromServer = (s) => ({
    mode: s.theme_mode, accent: s.accent_color, font: s.font_size, layout: s.product_layout,
    corner: s.button_style, motion: !!s.animations_enabled,
});

if (typeof matchMedia !== 'undefined') {
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => state.mode === 'system' && applyPrefs());
}
