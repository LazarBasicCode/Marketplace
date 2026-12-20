import { GlassInput } from '@/Components/liquid-glass/glass-input';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

export default function AuthField({ id, label, type = 'text', value, error, onChange, ...props }) {
    const [show, setShow] = useState(false);
    const isPassword = type === 'password';

    return (
        <div>
            <label htmlFor={id} className="auth-label">{label}</label>
            <GlassInput id={id} name={id} size="lg" material="tinted" className="w-full border border-[color:color-mix(in_srgb,var(--accent)_32%,transparent)] bg-white/5 text-white" required
                type={isPassword && show ? 'text' : type} value={value}
                onValueChange={(v) => onChange(v)} aria-invalid={!!error} clearable={!isPassword}
                end={isPassword && (
                    <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
                        {show ? <EyeOff /> : <Eye />}
                    </button>
                )} {...props} />
            {error && <p className="auth-error">{error}</p>}
        </div>
    );
}
