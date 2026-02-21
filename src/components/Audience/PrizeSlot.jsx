import React from 'react';
import { motion } from 'framer-motion';

const PrizeSlot = ({ prize, isActive }) => {
    const isWinner = prize.winner_token !== null;

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 50 }}
            animate={{
                opacity: 1,
                y: 0,
                scale: isActive ? 1.05 : 1
            }}
            transition={{
                type: 'spring',
                stiffness: 300,
                damping: 20,
            }}
            className={`
        relative p-2 md:p-6 border-[3px] md:border-4 transition-colors duration-300
        ${isActive
                    ? 'border-neon-strike bg-surface-raw z-20 shadow-[0_0_20px_-5px_rgba(255,42,84,0.5)] md:shadow-[0_0_40px_-10px_rgba(255,42,84,0.5)]'
                    : isWinner
                        ? 'border-cyber-success/30 bg-surface-raw/50'
                        : 'border-mute-slate/20 bg-transparent'}
      `}
        >
            <div className="flex flex-col md:flex-row justify-between items-start mb-2 md:mb-4 gap-1 md:gap-0">
                <span className="font-display text-lg md:text-2xl font-black tabular-nums tracking-tighter mix-blend-difference opacity-50 leading-none">
                    {prize.id.padStart(2, '0')}
                </span>
                <span className="text-[0.6rem] md:text-sm font-bold tracking-widest uppercase text-white md:text-right w-full md:max-w-[65%] leading-tight drop-shadow-md">
                    {prize.prize_name}
                </span>
            </div>

            <div className="flex-1 min-h-[4rem] md:min-h-[6rem] flex flex-col justify-end mt-1 md:mt-2 overflow-hidden">
                {isWinner ? (
                    <motion.div
                        initial={{ opacity: 0, filter: 'blur(10px)' }}
                        animate={{ opacity: 1, filter: 'blur(0px)' }}
                        className="flex flex-col h-full justify-end"
                    >
                        <h3 className="font-display text-lg sm:text-2xl md:text-3xl font-black uppercase leading-tight text-cyber-success mb-1 md:mb-2 line-clamp-2 break-words text-ellipsis">
                            {prize.winner_name}
                        </h3>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 mt-auto w-full">
                            <span className="bg-cyber-success/20 text-cyber-success px-1.5 py-0.5 sm:px-3 sm:py-1 text-sm sm:text-lg md:text-2xl font-black whitespace-nowrap w-fit">
                                TK: {prize.winner_token}
                            </span>
                            <span className="opacity-80 truncate text-[0.65rem] sm:text-xs md:text-sm font-medium">
                                {prize.winner_area}
                            </span>
                        </div>
                    </motion.div>
                ) : (
                    <div className="text-mute-slate flex gap-2">
                        {[...Array(6)].map((_, i) => (
                            <span key={i} className="inline-block w-6 h-8 bg-mute-slate/10" />
                        ))}
                    </div>
                )}
            </div>

            {isActive && !isWinner && (
                <div className="absolute top-0 left-0 w-full h-1 bg-neon-strike animate-pulse" />
            )}
        </motion.div>
    );
};

export default PrizeSlot;
