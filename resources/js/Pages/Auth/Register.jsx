import { GlassButton } from '@/Components/liquid-glass/glass-button';
import AuthField from '@/Components/AuthField';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';

export default function Register() {
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '', email: '', password: '', password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('register'), { onFinish: () => reset('password', 'password_confirmation') });
    };

    const field = (id, label, type, autoComplete) => (
        <AuthField id={id} label={label} type={type} autoComplete={autoComplete}
            value={data[id]} error={errors[id]} onChange={(v) => setData(id, v)} />
    );

    return (
        <GuestLayout side="left" heading="Open your shop" subheading="One account for buying and selling.">
            <Head title="Register" />

            <form onSubmit={submit} className="auth-form">
                {field('name', 'Enter your name', 'text', 'name')}
                {field('email', 'Enter your email', 'email', 'username')}
                {field('password', 'Enter your password', 'password', 'new-password')}
                {field('password_confirmation', 'Confirm your password', 'password', 'new-password')}
                <GlassButton type="submit" size="lg" material="tinted" className="w-full border border-[color:color-mix(in_srgb,var(--accent)_55%,transparent)] bg-[color:color-mix(in_srgb,var(--accent)_30%,transparent)] text-white" disabled={processing}>{processing ? 'Processing…' : 'Register'}</GlassButton>
                <p className="auth-switch">Already have an account? <Link href={route('login')}>Log In</Link></p>
            </form>
        </GuestLayout>
    );
}
