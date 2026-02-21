import React from 'react';
import useEventStore from '../../store/eventStore';
import PrizeSlot from './PrizeSlot';
import CelebrationScreen from './CelebrationScreen';
import { motion, AnimatePresence } from 'framer-motion';

const AudienceGrid = () => {
    const prizes = useEventStore(state => state.prizes);
    const currentSequence = useEventStore(state => state.currentSequence);
    const popupState = useEventStore(state => state.popupState);

    return (
        <>
            <div className="flex-1 flex flex-col justify-center w-full p-2 md:p-4">
                {/* Header */}
                <header className="mb-6 md:mb-12 border-b-2 border-neon-strike/30 pb-4 md:pb-6 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                    <div>
                        <h1 className="font-display text-4xl md:text-7xl font-black uppercase tracking-tighter text-white leading-none md:leading-tight">
                            Bumper <span className="text-neon-strike">Prize</span>
                        </h1>
                        <p className="text-mute-slate font-display text-sm md:text-xl tracking-widest mt-1 md:mt-2 uppercase">
                            By Fathima Tamil Choir | Live Draw Results
                        </p>
                    </div>
                    <div className="text-left md:text-right w-full md:w-auto flex flex-row md:flex-col justify-between items-end md:items-end border-t md:border-none border-mute-slate/20 pt-2 md:pt-0">
                        <div className="text-xs md:text-sm text-cyber-success uppercase tracking-[0.2em] mb-0 md:mb-1">
                            Sequence
                        </div>
                        <div className="font-display text-2xl md:text-4xl tabular-nums leading-none">
                            {Math.min(currentSequence, 12)}<span className="text-mute-slate/50">/12</span>
                        </div>
                    </div>
                </header>

                {/* Masonry Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 md:gap-4 auto-rows-fr">
                    {prizes.map((prize, idx) => (
                        <PrizeSlot
                            key={prize.id}
                            prize={prize}
                            isActive={currentSequence === parseInt(prize.id)}
                        />
                    ))}
                </div>
            </div>

            <AnimatePresence>
                {popupState.isOpen && (
                    <CelebrationScreen winnerData={popupState.winnerData} />
                )}
            </AnimatePresence>
        </>
    );
};

export default AudienceGrid;
