import React, { useEffect } from 'react';
import useEventStore from '../store/eventStore';

const Layout = ({ children }) => {
    const listenToPrizes = useEventStore(state => state.listenToPrizes);
    const listenToConfig = useEventStore(state => state.listenToConfig);

    useEffect(() => {
        // Initiate Firebase Realtime Listeners on App Mount
        const unsubscribePrizes = listenToPrizes();
        const unsubscribeConfig = listenToConfig();

        return () => {
            unsubscribePrizes && unsubscribePrizes();
            unsubscribeConfig && unsubscribeConfig();
        };
    }, [listenToPrizes, listenToConfig]);

    return (
        <div className="min-h-screen bg-void text-text-hero font-body relative isolation-auto">
            {/* Brutalist Noise Texture Overlay */}
            <div
                className="pointer-events-none fixed inset-0 z-0 opacity-20"
                style={{
                    backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.65%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")',
                    mixBlendMode: 'overlay'
                }}
            ></div>

            {/* Main Content */}
            <main className="relative z-10 container mx-auto px-6 py-12 h-screen flex flex-col">
                {children}
            </main>
        </div>
    );
};

export default Layout;
