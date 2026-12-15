import FluxLines from '@/Components/FluxLines';
import GlassSurface from '@/Components/GlassSurface';
import './auth.css';

export default function GuestLayout({ children, heading }) {
    return (
        <div className="auth">
            <div className="auth-bg">
                <FluxLines />
            </div>
            <main className="auth-card">
                <GlassSurface width="100%" height="auto" borderRadius={10} backgroundOpacity={0.15}
                    refraction={false} style={{ colorScheme: 'dark', border: '1px solid #ffffffb3' }}>
                    <div className="auth-body">
                        {heading && <h1>{heading}</h1>}
                        {children}
                    </div>
                </GlassSurface>
            </main>
        </div>
    );
}
