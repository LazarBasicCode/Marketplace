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
        <GuestLayout heading="Login">
            <Head title="Log in" />
            {status && <p className="mb-4 text-sm text-green-300">{status}</p>}

            <form onSubmit={submit} className="auth-form">
                <AuthField id="email" label="Enter your email" type="email" autoComplete="username" autoFocus
                    value={data.email} error={errors.email} onChange={(v) => setData('email', v)} />
                <AuthField id="password" label="Enter your password" type="password" autoComplete="current-password"
                    value={data.password} error={errors.password} onChange={(v) => setData('password', v)} />
                <div className="auth-row">
                    <label className="flex items-center gap-2">
                        <input type="checkbox" checked={data.remember} onChange={(e) => setData('remember', e.target.checked)} />
                        Remember me
                    </label>
                    {canResetPassword && <Link href={route('password.request')}>Forgot password?</Link>}
                </div>
                <button className="auth-submit" disabled={processing}>{processing ? 'Processing…' : 'Log In'}</button>
                <p className="auth-switch">Don’t have an account? <Link href={route('register')}>Register</Link></p>
            </form>
        </GuestLayout>
    );
}
