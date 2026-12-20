import { GlassButton } from '@/Components/liquid-glass/glass-button';
import { setLiveBackdrop } from '@/Components/liquid-glass/live-backdrop';
import { bgm, createBeatDetector } from '@/lib/bgm';
import { getPrefs } from '@/lib/prefs';
import { usePage } from '@inertiajs/react';
import { Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useSyncExternalStore } from 'react';

const POINTS = 72; // titik tepi bawah shape; makin banyak makin rapat/halus

// Latar: gambar dari Dev, lagu yang berulang, dan visualizer beat menggantung dari atas layar (tetap di belakang konten); background tidak ikut kena beat.
export default function Backdrop() {
    const bd = usePage().props.backdrop;
    const st = useSyncExternalStore(bgm.subscribe, bgm.get, bgm.get);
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
        const level = new Float32Array(POINTS);
        const next = new Float32Array(POINTS);
        const peak = new Float32Array(POINTS);
        const raw = new Float32Array(POINTS);
        let gpeak = 0;
        let beat = 0, raf = 0, w = 0, h = 0, frame = 0;
        let color = '#ffffff';
        // Warna pilihan Dev bila ada; jika tidak, hanya mengikuti mode terang/gelap (bukan warna aksen).
        // Dibaca ulang berkala agar ikut berubah saat mode diganti.
        const readColor = () => {
            if (/^#[0-9a-f]{6}$/i.test(bd.beat_warna ?? '')) { color = bd.beat_warna; return; } // warna pilihan Dev
            color = document.documentElement.dataset.theme === 'light' ? '#19223a' : '#ffffff';
        };
        readColor();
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
            if (frame++ % 20 === 0) readColor();
            const spec = bgm.spectrum();
            c.clearRect(0, 0, w, h);
            const live = spec && bgm.get().playing && getPrefs().motion;
            setLiveBackdrop(!!live); // kaca ikut menggambar ulang tiap frame selama visualizer bergerak
            if (live) {
                const r = detect(spec, bgm.sampleRate(), t);
                if (r.beat) beat = 1;
            }
            beat *= 0.9;

            // Tinggi target tiap titik: skala log dari bass (kiri) ke treble (kanan). Treble dikompensasi sedikit
            // (nada tinggi memang lebih lemah) dan dinormalkan sebagian terhadap puncak global, jadi tetap seimbang
            // kiri-kanan tapi masih punya naik-turun yang jelas.
            const usable = Math.floor(spec ? spec.length * 0.55 : 0);
            const lo = 2, ratio = usable / lo;
            if (live && usable > lo) {
                let frameMax = 0;
                for (let i = 0; i < POINTS; i++) {
                    const from = Math.floor(lo * Math.pow(ratio, i / POINTS));
                    const to = Math.max(from + 1, Math.floor(lo * Math.pow(ratio, (i + 1) / POINTS)));
                    let m = 0;
                    for (let b = from; b < to && b < usable; b++) if (spec[b] > m) m = spec[b];
                    raw[i] = (m / 255) * (1 + (i / (POINTS - 1)) * 1.3);
                    peak[i] = Math.max(raw[i], peak[i] * 0.995);
                    if (raw[i] > frameMax) frameMax = raw[i];
                }
                gpeak = Math.max(frameMax, gpeak * 0.997);
                // Kontras lokal: titik yang menonjol dibanding tetangganya dinaikkan, yang biasa saja ditekan,
                // sehingga bentuknya bergerigi dan tidak seragam.
                for (let i = 0; i < POINTS; i++) {
                    let sum = 0, n = 0;
                    for (let j = Math.max(0, i - 6); j <= Math.min(POINTS - 1, i + 6); j++) { sum += raw[j]; n++; }
                    const local = raw[i] / Math.max(sum / n, 0.08);
                    const ref = Math.max(0.3, 0.2 * peak[i] + 0.8 * gpeak);
                    const base = (raw[i] / ref) ** 2.4;
                    const kick = i < POINTS * 0.3 ? beat * 0.18 : 0;
                    const target = Math.min(1, Math.max(0.03, base * (0.5 + 0.5 * Math.min(local, 2.2)) + kick));
                    level[i] += (target - level[i]) * (target > level[i] ? 0.65 : 0.2);
                }
            } else {
                for (let i = 0; i < POINTS; i++) level[i] += (0.04 - level[i]) * 0.14;
            }
            // Haluskan antar-tetangga supaya jadi satu bentuk, bukan tiang-tiang terpisah.
            for (let i = 0; i < POINTS; i++) {
                const a = level[Math.max(0, i - 1)], b = level[i], d = level[Math.min(POINTS - 1, i + 1)];
                next[i] = (a + b * 6 + d) / 8;
            }

            const base = 3;                        // tebal minimum shape saat hening
            const amp = h - base - 2;
            const step = w / (POINTS - 1);
            const y = (i) => base + next[i] * amp * (0.9 + beat * 0.1);

            // Shape menggantung dari atas; hanya tepi bawahnya yang bergerak.
            c.beginPath();
            c.moveTo(0, 0);
            c.lineTo(0, y(0));
            for (let i = 1; i < POINTS; i++) {
                const mx = (i - 0.5) * step, my = (y(i - 1) + y(i)) / 2;
                c.quadraticCurveTo((i - 1) * step, y(i - 1), mx, my);
            }
            c.lineTo(w, y(POINTS - 1));
            c.lineTo(w, 0);
            c.closePath();
            c.fillStyle = color;
            c.globalAlpha = 1; // pekat, tanpa transparansi
            c.fill();
        };
        raf = requestAnimationFrame(draw);
        return () => { cancelAnimationFrame(raf); ro.disconnect(); setLiveBackdrop(false); };
    }, [bd?.beat, bd?.lagu, bd?.beat_warna]);

    if (!bd) return null;
    return (
        <>
            <div className="bd" aria-hidden>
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
