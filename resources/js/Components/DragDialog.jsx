import { GlassDialogContent, GlassDialogTitle } from '@/Components/liquid-glass/glass-dialog';
import { sfx } from '@/lib/sound';
import { createContext, useContext, useEffect, useRef, useState } from 'react';

const Handle = createContext({});

// Dialog kaca yang bisa digeser: tahan dan seret judulnya. Posisi kembali ke tengah saat dibuka lagi.
export function DragContent({ children, style, ...rest }) {
    const [pos, setPos] = useState(null);
    const drag = useRef(null);
    useEffect(() => { sfx.open(); return () => sfx.close(); }, []);

    const handle = {
        title: 'Tahan dan geser',
        style: { cursor: 'grab', touchAction: 'none', userSelect: 'none' },
        onPointerDown(e) {
            if (e.button !== 0) return;
            const box = e.currentTarget.closest('[role="dialog"]')?.getBoundingClientRect();
            if (!box) return;
            drag.current = { dx: e.clientX - box.left, dy: e.clientY - box.top, w: box.width, h: box.height };
            e.currentTarget.setPointerCapture(e.pointerId);
            e.currentTarget.style.cursor = 'grabbing';
        },
        onPointerMove(e) {
            const d = drag.current;
            if (!d) return;
            setPos({
                x: Math.min(Math.max(0, e.clientX - d.dx), Math.max(0, innerWidth - d.w)),
                y: Math.min(Math.max(0, e.clientY - d.dy), Math.max(0, innerHeight - d.h)),
            });
        },
        onPointerUp(e) { drag.current = null; e.currentTarget.style.cursor = 'grab'; },
    };

    const moved = pos ? { inset: 'auto', margin: 0, left: pos.x, top: pos.y } : null;
    return (
        <Handle.Provider value={handle}>
            <GlassDialogContent live {...rest} style={{ ...style, ...moved }}>{children}</GlassDialogContent>
        </Handle.Provider>
    );
}

export function DragTitle({ children, ...rest }) {
    const h = useContext(Handle);
    return <GlassDialogTitle {...h} {...rest}>{children}</GlassDialogTitle>;
}
