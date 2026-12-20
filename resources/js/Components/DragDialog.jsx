import { GlassDialogContent, GlassDialogTitle } from '@/Components/liquid-glass/glass-dialog';
import { sfx } from '@/lib/sound';
import { useEffect } from 'react';

// Dialog kaca yang diam di tengah (tidak bisa digeser, dan tidak live: latarnya tidak bergerak di belakangnya).
// Nama DragContent/DragTitle dipertahankan supaya pemakainya tidak perlu diubah.
export function DragContent({ children, ...rest }) {
    useEffect(() => { sfx.open(); return () => sfx.close(); }, []);
    return <GlassDialogContent {...rest}>{children}</GlassDialogContent>;
}

export function DragTitle({ children, ...rest }) {
    return <GlassDialogTitle {...rest}>{children}</GlassDialogTitle>;
}
