import Glass from '@/Components/Glass';

export default function AuthButton({ busy, children }) {
    return (
        <div className="btn">
            <Glass height={56} radius={28}>
                <button disabled={busy}>{busy ? <span className="spinner" aria-label="Memproses" /> : children}</button>
            </Glass>
        </div>
    );
}
