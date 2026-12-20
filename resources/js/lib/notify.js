import { createToaster } from '@/Components/liquid-glass/glass-toast';
import { sfx } from './sound';

// Satu antrean toast untuk seluruh aplikasi; ditampilkan oleh <GlassToaster toaster={toaster} /> di layout.
export const toaster = createToaster();

export const notify = {
    success: (title, opts) => { sfx.success(); return toaster.success(title, opts); },
    error: (title, opts) => { sfx.error(); return toaster.error(title, opts); },
    info: (title, opts) => { sfx.info(); return toaster.info(title, opts); },
    warning: (title, opts) => { sfx.warning(); return toaster.warning(title, opts); },
    promise: (fn, opts) => toaster.promise(fn, opts),
};
