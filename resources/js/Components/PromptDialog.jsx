import { DragContent, DragTitle } from '@/Components/DragDialog';
import { GlassButton } from '@/Components/liquid-glass/glass-button';
import { GlassDialog, GlassDialogClose, GlassDialogDescription, GlassDialogFooter } from '@/Components/liquid-glass/glass-dialog';
import { useState } from 'react';

// Dialog konfirmasi. Beri `label` untuk meminta teks (mis. alasan); tanpa label hanya konfirmasi.
export default function PromptDialog({ open, onOpenChange, title, description, label, confirmLabel = 'Lanjutkan', expect, onSubmit }) {
    const [value, setValue] = useState('');
    const ok = (!label || value.trim()) && (!expect || value === expect);
    const go = (e) => { e.preventDefault(); if (ok) { onSubmit(value.trim()); setValue(''); onOpenChange(false); } };
    return (
        <GlassDialog open={open} onOpenChange={(o) => { if (!o) setValue(''); onOpenChange(o); }}>
            <DragContent>
                <DragTitle>{title}</DragTitle>
                {description && <GlassDialogDescription>{description}</GlassDialogDescription>}
                <form id="prompt-form" onSubmit={go}>
                    {label && (
                        <label className="fld mt-3"><span>{label}</span>
                            <input className="fld-ctl" autoFocus value={value} onChange={(e) => setValue(e.target.value)} />
                        </label>
                    )}
                </form>
                <GlassDialogFooter>
                    <GlassDialogClose>Batal</GlassDialogClose>
                    <GlassButton type="submit" form="prompt-form" disabled={!ok}>{confirmLabel}</GlassButton>
                </GlassDialogFooter>
            </DragContent>
        </GlassDialog>
    );
}
