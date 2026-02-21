import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import useEventStore from '../../store/eventStore';

const CelebrationScreen = ({ winnerData }) => {
    const closePopup = useEventStore(state => state.closePopup);
    useEffect(() => {
        // Infinite Confetti loop
        const duration = 15 * 1000;
        let animationEnd = Date.now() + duration;
        let skew = 1;

        const randomInRange = (min, max) => Math.random() * (max - min) + min;

        let frameId;
        const frame = () => {
            const timeLeft = animationEnd - Date.now();
            confetti({
                particleCount: 2,
                startVelocity: randomInRange(10, 30),
                ticks: 200,
                origin: {
                    x: Math.random(),
                    y: (Math.random() * skew) - 0.2
                },
                colors: ['#FF2A54', '#00E5FF', '#FAFAFA', '#FFD700'],
                shapes: ['square', 'circle'],
                gravity: randomInRange(0.8, 1.2),
                scalar: randomInRange(0.8, 1.4),
                drift: randomInRange(-0.4, 0.4)
            });

            // Loop forever by pushing the end time forward continuously
            animationEnd = Date.now() + duration;
            frameId = requestAnimationFrame(frame);
        };

        frame();

        return () => {
            cancelAnimationFrame(frameId);
        };
    }, []);

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.9, filter: 'blur(10px)' }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            onClick={closePopup}
            className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-3xl bg-void/80 cursor-pointer"
        >
            <div className="text-center w-full max-w-5xl px-8 relative pointer-events-none">
                <motion.div
                    initial={{ y: 100, rotateX: -90, opacity: 0 }}
                    animate={{ y: 0, rotateX: 0, opacity: 1 }}
                    transition={{ type: "spring", damping: 15, mass: 1, delay: 0.2 }}
                    style={{ transformStyle: 'preserve-3d' }}
                >
                    <div className="text-neon-strike font-display text-sm md:text-2xl uppercase tracking-[0.2em] md:tracking-[0.5em] mb-4 md:mb-6">
                        Winner • Prize {winnerData.prizeSequence}
                    </div>

                    <h1 className="font-display text-5xl sm:text-7xl md:text-8xl lg:text-[10rem] font-black uppercase text-white leading-none mb-8 md:mb-12 drop-shadow-[0_0_20px_rgba(0,229,255,1)] md:drop-shadow-[0_0_50px_rgba(0,229,255,1)] mix-blend-screen scale-100 md:scale-110 break-words">
                        {winnerData.name}
                    </h1>

                    <div className="flex flex-col md:flex-row justify-center items-center gap-4 md:gap-8 mb-10 md:mb-16">
                        <div className="bg-cyber-success border-cyber-success border py-3 px-6 md:py-6 md:px-12 text-3xl md:text-5xl font-black font-display tracking-widest text-void shadow-[0_0_30px_-5px_rgba(0,229,255,0.8)] md:shadow-[0_0_60px_-10px_rgba(0,229,255,0.8)]">
                            TK: {winnerData.token}
                        </div>
                        {winnerData.area && (
                            <div className="border-[3px] md:border-4 border-white/40 py-2.5 px-6 md:py-5 md:px-10 text-xl md:text-3xl font-bold uppercase tracking-widest text-white backdrop-blur-sm text-center">
                                {winnerData.area}
                            </div>
                        )}
                    </div>

                    <div className="text-mute-slate font-display tracking-[0.15em] md:tracking-[0.3em] uppercase opacity-50 animate-pulse mt-8 md:mt-12 text-xs md:text-base">
                        [ Click anywhere to continue ]
                    </div>
                </motion.div>
            </div>
        </motion.div>
    );
};

export default CelebrationScreen;
