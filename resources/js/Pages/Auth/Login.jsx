import { GlassButton } from '@/Components/liquid-glass/glass-button';
import { Checkbox } from '@/Components/liquid-glass/controls/Checkbox';
import AuthField from '@/Components/AuthField';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';

export default function Login({ status, canResetPassword }) {
    const { data, setData, post, processing, errors, reset } = useForm({ email: '', password: '', remember: false });

    const submit = (e) => {
        e.preventDefault();
        post(route('login'), { onFinish: () => reset('password') });
    };

    return (
        <GuestLayout heading="Welcome back" subheading="Sign in to keep buying and selling.">
            <Head title="Log in" />
            {status && <p className="mb-4 text-sm text-green-300">{status}</p>}

            <form onSubmit={submit} className="auth-form">
                <AuthField id="email" label="Enter your email" type="email" autoComplete="username" autoFocus
                    value={data.email} error={errors.email} onChange={(v) => setData('email', v)} />
                <AuthField id="password" label="Enter your password" type="password" autoComplete="current-password"
                    value={data.password} error={errors.password} onChange={(v) => setData('password', v)} />
                <div className="auth-row">
                    <Checkbox theme="dark" label="Remember me" checked={data.remember}
                        onChange={(v) => setData('remember', v)} />
                    {canResetPassword && <Link href={route('password.request')}>Forgot password?</Link>}
                </div>
                <GlassButton type="submit" size="lg" material="tinted" className="w-full border border-[color:color-mix(in_srgb,var(--accent)_55%,transparent)] bg-[color:color-mix(in_srgb,var(--accent)_30%,transparent)] text-white" disabled={processing}>{processing ? 'Processing…' : 'Log In'}</GlassButton>
                <p className="auth-switch">Don’t have an account? <Link href={route('register')}>Register</Link></p>
            </form>
        </GuestLayout>
    );
}
