import ApplicationLogo from '@/Components/ApplicationLogo';
import FluxLines from '@/Components/FluxLines';
import { Link } from '@inertiajs/react';

export default function GuestLayout({ children }) {
    return (
        <div className="relative flex min-h-screen flex-col items-center pt-6 sm:justify-center sm:pt-0">
            {/* Background FluxLines memenuhi layar */}
            <div className="fixed inset-0 -z-10">
                <FluxLines
                    colors={["#ffffff","#ffffff","#ffffff"]}
                    glow={2}
                    rimWidth={0.2}
                    lineWidth={1}
                    flowDirection="down"
                    mouseInteraction
                    clickSwirl
                    speed={0.5}
                    scale={1.6}
                    turbulence={1}
                    fluidity={0.1}
                    sharpness={2.5}
                    shimmer={1.5}
                    mouseStrength={1}
                    mouseRadius={0.35}
                    intro
                    lightMode={false}
                />
            </div>

            <div>
                <Link href="/">
                    <ApplicationLogo className="h-20 w-20 fill-current text-white" />
                </Link>
            </div>

            {/* Kotak Form Login dengan efek kaca (Liquid Glass / Glassmorphism) */}
            <div className="mt-6 w-full overflow-hidden rounded-2xl border border-white/25 bg-white/80 px-6 py-4 shadow-2xl backdrop-blur-md sm:max-w-md">
                {children}
            </div>
        </div>
    );
}
