import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

export default function AuthField({ id, label, type = 'text', value, error, onChange, ...props }) {
    const [show, setShow] = useState(false);
    const isPassword = type === 'password';

    return (
        <div>
            <div className="field">
                <input id={id} name={id} type={isPassword && show ? 'text' : type} value={value}
                    placeholder=" " required onChange={(e) => onChange(e.target.value)} {...props} />
                <label htmlFor={id}>{label}</label>
                {isPassword && (
                    <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
                        {show ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                )}
            </div>
            {error && <p className="auth-error">{error}</p>}
        </div>
    );
}
