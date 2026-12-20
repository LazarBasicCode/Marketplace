import { getPrefs } from './prefs';

// Efek suara dibuat langsung dengan Web Audio (tanpa file audio), jadi ringan.
let ctx;
const audio = () => {
    if (!ctx) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        ctx = new C();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
};

function tone({ f, to, d = 0.12, type = 'sine', v = 0.5, at = 0 }) {
    const p = getPrefs();
    if (!p.sound) return;
    const c = audio();
    if (!c) return;
    const t = c.currentTime + at;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v * p.volume * 0.3), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + d + 0.03);
}

export const sfx = {
    click: () => tone({ f: 560, to: 400, d: 0.045, type: 'triangle', v: 0.45 }),
    open: () => { tone({ f: 340, to: 640, d: 0.15 }); },
    close: () => tone({ f: 560, to: 300, d: 0.12 }),
    success: () => { tone({ f: 660, d: 0.11 }); tone({ f: 990, d: 0.2, at: 0.09 }); },
    info: () => { tone({ f: 740, d: 0.09 }); tone({ f: 740, d: 0.14, at: 0.12, v: 0.35 }); },
    warning: () => { tone({ f: 420, to: 380, d: 0.16, type: 'triangle' }); tone({ f: 420, to: 380, d: 0.16, type: 'triangle', at: 0.18 }); },
    error: () => tone({ f: 230, to: 140, d: 0.3, type: 'square', v: 0.3 }),
};
