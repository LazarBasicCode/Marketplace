// Lagu latar + analisis beat. Satu instance di level modul, jadi lagu terus berjalan
// (dan tidak mulai dari awal) saat Inertia berpindah halaman.
const KEY = 'istore.bgm';
const load = () => { try { return { on: true, vol: 0.5, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { on: true, vol: 0.5 }; } };

let state = { ...load(), playing: false, blocked: false, src: null };
const subs = new Set();
const emit = () => subs.forEach((f) => f());
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ on: state.on, vol: state.vol })); } catch { /* diblokir */ } };

let audio = null, ctx = null, analyser = null, freq = null, gain = null;

// Volume/mute hanya mengatur suara yang keluar. Analisis diambil SEBELUM gain, jadi visualizer
// tetap penuh walau volume kecil atau musik dibisukan (lagu tetap berjalan, hanya senyap).
const level = () => (state.on ? state.vol : 0);
function applyVolume() {
    if (gain) { gain.gain.value = level(); if (audio) audio.volume = 1; }
    else if (audio) audio.volume = level();
}

function el() {
    if (audio) return audio;
    audio = new Audio();
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = level();
    audio.addEventListener('play', () => { state = { ...state, playing: true, blocked: false }; emit(); });
    audio.addEventListener('pause', () => { state = { ...state, playing: false }; emit(); });
    return audio;
}

// AudioContext baru boleh dibuat/dilanjutkan setelah gerakan pengguna.
function graph() {
    if (analyser) { ctx.state === 'suspended' && ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.72;
    freq = new Uint8Array(analyser.frequencyBinCount);
    gain = ctx.createGain();
    const src = ctx.createMediaElementSource(el());
    src.connect(analyser);   // jalur analisis: tidak terpengaruh volume
    src.connect(gain);       // jalur suara: ikut volume/mute
    gain.connect(ctx.destination);
    applyVolume();
}

async function tryPlay() {
    if (!audio || !audio.src) return;
    try { graph(); await audio.play(); } catch { state = { ...state, blocked: true }; emit(); }
}

export const bgm = {
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
    get: () => state,
    setSource(url) {
        const a = el();
        if (!url) { a.pause(); a.removeAttribute('src'); a.load(); state = { ...state, src: null, playing: false }; emit(); return; }
        const abs = new URL(url, location.href).href;
        if (a.src === abs) return;
        a.src = abs;
        state = { ...state, src: url };
        emit();
        tryPlay();
    },
    // Browser menolak autoplay: mulai pada gerakan pertama pengguna.
    resumeOnGesture() { if (state.blocked) tryPlay(); },
    toggle() {
        state = { ...state, on: !state.on }; save();
        applyVolume();       // bisu = gain 0, lagu tetap jalan agar visualizer tetap bergerak
        tryPlay();
        emit();
    },
    setVolume(v) { state = { ...state, vol: v }; save(); applyVolume(); emit(); },
    // Data frekuensi saat ini (0-255 per bin), atau null bila belum ada analisis.
    spectrum() { if (!analyser) return null; analyser.getByteFrequencyData(freq); return freq; },
    sampleRate: () => ctx?.sampleRate ?? 44100,
    bins: () => analyser?.frequencyBinCount ?? 0,
};

// Deteksi beat: energi bass sekarang dibanding rata-rata ~0.7 detik terakhir.
export function createBeatDetector() {
    const hist = [];
    let last = 0;
    return (spec, sampleRate, now) => {
        const binHz = sampleRate / 2 / spec.length;
        const hi = Math.max(2, Math.round(200 / binHz)); // ±40-200 Hz: kick dan bass
        let e = 0;
        for (let i = 1; i <= hi; i++) e += spec[i] * spec[i];
        e = Math.sqrt(e / hi) / 255;
        hist.push(e);
        if (hist.length > 43) hist.shift();
        const avg = hist.reduce((a, b) => a + b, 0) / hist.length;
        const beat = hist.length > 10 && e > 0.35 && e > avg * 1.18 && now - last > 200;
        if (beat) last = now;
        return { beat, energy: e };
    };
}
