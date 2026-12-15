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
        <GuestLayout heading="Register">
            <Head title="Register" />

            <form onSubmit={submit} className="auth-form">
                {field('name', 'Enter your name', 'text', 'name')}
                {field('email', 'Enter your email', 'email', 'username')}
                {field('password', 'Enter your password', 'password', 'new-password')}
                {field('password_confirmation', 'Confirm your password', 'password', 'new-password')}
                <button className="auth-submit" disabled={processing}>{processing ? 'Processing…' : 'Register'}</button>
                <p className="auth-switch">Already have an account? <Link href={route('login')}>Log In</Link></p>
            </form>
        </GuestLayout>
    );
}
