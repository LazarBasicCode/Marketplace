import { GlassButton } from '@/Components/liquid-glass/glass-button';
import { bgm, createBeatDetector } from '@/lib/bgm';
import { getPrefs } from '@/lib/prefs';
import { usePage } from '@inertiajs/react';
import { Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useSyncExternalStore } from 'react';

const BARS = 56;

// Latar: gambar dari Dev, lagu yang berulang, dan visualizer beat tepat di bawah navbar (tetap di belakang konten).
export default function Backdrop() {
    const bd = usePage().props.backdrop;
    const st = useSyncExternalStore(bgm.subscribe, bgm.get, bgm.get);
    const layer = useRef(null);
    const canvas = useRef(null);

    useEffect(() => { bgm.setSource(bd?.lagu ?? null); }, [bd?.lagu]);

    useEffect(() => {
        const go = () => bgm.resumeOnGesture();
        addEventListener('pointerdown', go); addEventListener('keydown', go);
        return () => { removeEventListener('pointerdown', go); removeEventListener('keydown', go); };
    }, []);

    useEffect(() => {
        const cv = canvas.current;
        if (!cv || !bd?.beat || !bd?.lagu) return;
        const c = cv.getContext('2d');
        const detect = createBeatDetector();
        const level = new Float32Array(BARS);
        let beat = 0, raf = 0, w = 0, h = 0;
        const accent = () => getComputedStyle(document.querySelector('.app') ?? document.documentElement).getPropertyValue('--primary').trim() || '#7b93ec';
        const fit = () => {
            const dpr = Math.min(devicePixelRatio || 1, 2);
            w = cv.clientWidth; h = cv.clientHeight;
            cv.width = w * dpr; cv.height = h * dpr;
            c.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        fit();
        const ro = new ResizeObserver(fit); ro.observe(cv);

        const draw = (t) => {
            raf = requestAnimationFrame(draw);
            const spec = bgm.spectrum();
            c.clearRect(0, 0, w, h);
            const live = spec && bgm.get().playing && getPrefs().motion;
            if (live) {
                const r = detect(spec, bgm.sampleRate(), t);
                if (r.beat) beat = 1;
            }
            beat *= 0.9;
            if (layer.current) layer.current.style.setProperty('--beat', beat.toFixed(3));
            const color = accent();
            const gap = 4, bw = Math.max(2, w / BARS - gap);
            const usable = Math.floor(spec ? spec.length * 0.55 : 0); // sisi atas spektrum nyaris kosong
            c.fillStyle = color;
            c.shadowColor = color;
            c.shadowBlur = 6 + beat * 16;
            for (let i = 0; i < BARS; i++) {
                // Skala log: bass di tengah, treble ke tepi (simetris).
                const k = Math.abs(i - (BARS - 1) / 2) / ((BARS - 1) / 2);
                const bin = live ? Math.min(usable - 1, Math.floor(Math.pow(k, 1.6) * usable) + 1) : 0;
                const target = live ? (spec[bin] / 255) ** 1.4 : 0.04;
                level[i] += (target - level[i]) * (target > level[i] ? 0.5 : 0.14);
                const bh = Math.max(3, level[i] * h * (0.85 + beat * 0.15));
                const x = i * (bw + gap) + (w - BARS * (bw + gap) + gap) / 2;
                c.globalAlpha = 0.28 + level[i] * 0.4 + beat * 0.2;
                c.beginPath();
                c.roundRect(x, (h - bh) / 2, bw, bh, bw / 2);
                c.fill();
            }
        };
        raf = requestAnimationFrame(draw);
        return () => { cancelAnimationFrame(raf); ro.disconnect(); };
    }, [bd?.beat, bd?.lagu]);

    if (!bd) return null;
    return (
        <>
            <div className="bd" ref={layer} aria-hidden>
                {bd.image && <div className="bd-img" style={{ backgroundImage: `url("${bd.image}")` }} />}
                <div className="bd-shade" />
                {bd.lagu && bd.beat && <canvas ref={canvas} className="bd-beat" />}
            </div>
            {bd.lagu && (
                <div className="bgm-ctl" data-blocked={st.blocked && st.on ? '' : undefined}>
                    <GlassButton size="lg" icon={st.on ? <Volume2 /> : <VolumeX />} aria-label={st.on ? 'Matikan musik' : 'Nyalakan musik'}
                        className="!px-3.5" onClick={() => bgm.toggle()} />
                    <input type="range" min="0" max="1" step="0.05" value={st.vol} aria-label="Volume musik"
                        onChange={(e) => bgm.setVolume(Number(e.target.value))} />
                </div>
            )}
        </>
    );
}
