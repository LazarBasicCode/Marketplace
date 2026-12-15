import GlassSurface from '@/Components/GlassSurface';

const isChromium = /Chrome\//.test(navigator.userAgent);

// Pembiasan penuh hanya untuk kartu utama (refract), elemen kecil pakai blur agar ringan.
export default function Glass({ children, refract = false, radius = 18, height = 'auto' }) {
    return (
        <GlassSurface width="100%" height={height} borderRadius={radius} backgroundOpacity={0.1}
            refraction={refract && isChromium} style={{ colorScheme: 'dark' }}>
            {children}
        </GlassSurface>
    );
}
