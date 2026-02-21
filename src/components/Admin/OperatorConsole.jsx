import React, { useState, useEffect, useRef } from 'react';
import { db } from '../../services/firebase';
import { doc, runTransaction, getDoc, collection, getDocs, writeBatch, setDoc } from 'firebase/firestore';
import { Link } from 'react-router-dom';
import useEventStore from '../../store/eventStore';

const OperatorConsole = () => {
    const [tokenInput, setTokenInput] = useState('');
    const [error, setError] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [resetMode, setResetMode] = useState(false);
    const [editModeId, setEditModeId] = useState(null);
    const inputRef = useRef(null);

    const currentSequence = useEventStore(state => state.currentSequence);
    const drawDirection = useEventStore(state => state.drawDirection);
    const prizes = useEventStore(state => state.prizes);
    const isAuth = useEventStore(state => state.isAuth);

    useEffect(() => {
        inputRef.current?.focus();
    }, [isSubmitting]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);

        const token = tokenInput.trim();
        if (!token) return;

        if (drawDirection === 'up' && currentSequence > 12) {
            setError("Event Complete. All prizes assigned.");
            return;
        }

        if (drawDirection === 'down' && currentSequence < 1) {
            setError("Event Complete. All prizes assigned backwards.");
            return;
        }

        setIsSubmitting(true);

        try {
            await runTransaction(db, async (transaction) => {
                const participantRef = doc(db, 'participants', token);
                const prizeRef = doc(db, 'prizes', String(currentSequence));
                const configRef = doc(db, 'config', 'event_state');

                const [participantDoc, prizeDoc, configDoc] = await Promise.all([
                    transaction.get(participantRef),
                    transaction.get(prizeRef),
                    transaction.get(configRef)
                ]);

                if (!participantDoc.exists()) {
                    throw new Error("Invalid Token Number.");
                }

                const pData = participantDoc.data();
                if (pData.has_won) {
                    throw new Error(`Token already assigned to Prize!`);
                }

                let prData = { winner_token: null };
                if (prizeDoc.exists()) {
                    prData = prizeDoc.data();
                }

                if (prData.winner_token !== null) {
                    throw new Error("Target prize already has a winner! Refresh page.");
                }

                const currentSeqFromDb = configDoc.exists() ? configDoc.data().current_sequence : 1;
                if (currentSeqFromDb !== currentSequence) {
                    throw new Error("Race condition detected. Try again.");
                }

                // Writes
                transaction.set(participantRef, { has_won: true }, { merge: true });
                transaction.set(prizeRef, {
                    winner_token: token,
                    winner_name: pData.name,
                    winner_area: pData.community_area,
                    assigned_at: new Date()
                }, { merge: true });
                // Determine the next sequence based on direction
                let nextSeq = currentSeqFromDb;
                if (drawDirection === 'up') {
                    nextSeq = currentSeqFromDb + 1;
                } else {
                    nextSeq = currentSeqFromDb - 1;
                }

                transaction.set(configRef, { current_sequence: nextSeq }, { merge: true });

                // Trigger popup via DB listener rather than direct state, but for instant UI we can do it here:
                useEventStore.getState().triggerCelebration({
                    token,
                    name: pData.name,
                    area: pData.community_area,
                    prizeSequence: currentSeqFromDb
                });
            });

            setTokenInput('');
        } catch (err) {
            setError(err.message || "An unknown error occurred.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const executeReset = async () => {
        setIsSubmitting(true);
        setResetMode(false);
        try {
            // Free Spark Plan does not allow deleting collections easily. 
            // We will loop and update the 11 prizes, and reset config.
            const batch = writeBatch(db);

            const PRIZE_LIST = [
                "1-GM GOLD COIN",
                "1-GM GOLD COIN",
                "1-GM GOLD COIN",
                "ANANDA GRINDER",
                "IMPEX COOKING STOVE",
                "VIJAYALAKSHMI MIXER",
                "ANANDA COOKER",
                "FAN",
                "SMART WATCH",
                "S.S KITCHENWARES",
                "GLASS KITCHENWARES",
                "FLASK + NUTS"
            ];

            prizes.forEach(p => {
                const idx = parseInt(p.id) - 1;
                batch.set(doc(db, 'prizes', p.id), {
                    prize_name: PRIZE_LIST[idx] || `Prize ${p.id}`,
                    winner_token: null, winner_name: null, winner_area: null, assigned_at: null
                }, { merge: true });

                if (p.winner_token) {
                    batch.set(doc(db, 'participants', p.winner_token), { has_won: false }, { merge: true });
                }
            });

            // If there were only 11 prizes in DB, we must also ensure 12 is initialized
            if (prizes.length < 12) {
                batch.set(doc(db, 'prizes', '12'), {
                    prize_name: PRIZE_LIST[11],
                    winner_token: null, winner_name: null, winner_area: null
                }, { merge: true });
            }

            batch.set(doc(db, 'config', 'event_state'), { current_sequence: 1, draw_direction: 'up' }, { merge: true });
            await batch.commit();

            alert("Event Reset Successfully.");
        } catch (err) {
            alert("Reset failed: " + err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const executeEdit = async (prizeId, winnerToken) => {
        setIsSubmitting(true);
        setEditModeId(null);
        try {
            await runTransaction(db, async (t) => {
                const pRef = doc(db, 'prizes', prizeId);
                const partRef = doc(db, 'participants', winnerToken);
                const cRef = doc(db, 'config', 'event_state');

                const cDoc = await t.get(cRef);
                const currentSeq = cDoc.data().current_sequence;

                // Unassign
                t.set(pRef, { winner_token: null, winner_name: null, winner_area: null, assigned_at: null }, { merge: true });
                t.set(partRef, { has_won: false }, { merge: true });

                // Only revert seq if we are editing the most recently assigned prize
                // Otherwise we leave a gap that the operator must fill by editing config manually (out of scope for simple reset), 
                // OR we just force sequence back to this ID (Simple approach).
                t.set(cRef, { current_sequence: Math.min(parseInt(prizeId), currentSeq) }, { merge: true });
            });
        } catch (err) {
            alert("Edit failed: " + err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSequenceOverride = async (delta) => {
        const newSeq = Math.max(1, Math.min(currentSequence + delta, 13));
        if (newSeq === currentSequence) return;

        let newDirection = drawDirection;
        // Auto-switch direction based on user manually jumping to extremes
        if (newSeq === 1) newDirection = 'up';
        if (newSeq === 12) newDirection = 'down';

        setIsSubmitting(true);
        try {
            await setDoc(doc(db, 'config', 'event_state'), {
                current_sequence: newSeq,
                draw_direction: newDirection
            }, { merge: true });
        } catch (err) {
            alert("Sequence change failed: " + err.message);
        } finally {
            setIsSubmitting(false);
            // Wait for DB listener to sync back sequence
        }
    };

    if (!isAuth) {
        return (
            <div className="flex items-center justify-center flex-1">
                <Link to="/admin" className="text-neon-strike underline text-2xl">Requires Admin Access. Login.</Link>
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col max-w-4xl w-full mx-auto p-4 md:p-8">
            <header className="mb-8 md:mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b-2 border-mute-slate/30 pb-4">
                <h1 className="font-display text-3xl md:text-4xl font-black uppercase tracking-widest text-white leading-tight">
                    Operator <span className="text-cyber-success block md:inline">Console</span>
                </h1>
                <div className="flex gap-2 md:gap-4 items-center flex-wrap w-full md:w-auto mt-2 md:mt-0">
                    <Link to="/admin/upload" className="px-4 py-2 border border-cyber-success text-cyber-success font-bold uppercase hover:bg-cyber-success hover:text-void transition">
                        Upload CSV
                    </Link>
                    {resetMode ? (
                        <div className="flex items-center gap-2 bg-neon-strike/20 p-1 border border-neon-strike">
                            <span className="text-neon-strike font-bold px-2 uppercase text-sm">Are you sure?</span>
                            <button onClick={executeReset} className="px-4 py-1 bg-neon-strike text-white font-bold uppercase hover:bg-white hover:text-neon-strike transition">
                                Yes, Reset
                            </button>
                            <button onClick={() => setResetMode(false)} className="px-4 py-1 bg-transparent text-white font-bold uppercase hover:text-mute-slate transition">
                                Cancel
                            </button>
                        </div>
                    ) : (
                        <button onClick={() => setResetMode(true)} className="px-4 py-2 bg-neon-strike font-bold uppercase text-white hover:bg-white hover:text-neon-strike transition">
                            Reset Event
                        </button>
                    )}
                </div>
            </header>

            {/* Main Input Area */}
            <div className="bg-surface-raw p-4 md:p-12 mb-8 md:mb-12 border border-mute-slate/20 flex flex-col items-center">
                <div className="mb-6 md:mb-8 flex flex-wrap justify-center items-center gap-2 md:gap-6 w-full">
                    <button
                        onClick={() => handleSequenceOverride(-1)}
                        disabled={isSubmitting || currentSequence <= 1}
                        className="text-mute-slate flex-1 md:flex-none hover:text-white disabled:opacity-30 disabled:cursor-not-allowed font-display uppercase tracking-widest text-xs md:text-sm px-2 md:px-4 py-3 md:py-2 border border-mute-slate/30 transition-all hover:bg-mute-slate/20 flex justify-center items-center gap-1"
                    >
                        <span>◀</span> <span className="hidden sm:inline">PREV</span>
                    </button>

                    <div className="text-white font-display tracking-widest uppercase text-sm md:text-lg border-b border-cyber-success/50 pb-1 flex flex-col md:flex-row items-center order-first md:order-none w-full md:w-auto mb-4 md:mb-0">
                        <span className="text-mute-slate text-xs md:text-sm mb-1 md:mb-0 md:mr-2">Current Target:</span>
                        <span className="flex-nowrap">Prize <span className="text-cyber-success font-black text-xl md:text-2xl tabular-nums ml-1 md:ml-2">{(drawDirection === 'up' && currentSequence > 12) || (drawDirection === 'down' && currentSequence < 1) ? 'COMPLETE' : currentSequence}</span></span>
                    </div>

                    <button
                        onClick={() => handleSequenceOverride(1)}
                        disabled={isSubmitting || currentSequence > 12}
                        className="text-mute-slate flex-1 md:flex-none hover:text-white disabled:opacity-30 disabled:cursor-not-allowed font-display uppercase tracking-widest text-xs md:text-sm px-2 md:px-4 py-3 md:py-2 border border-mute-slate/30 transition-all hover:bg-mute-slate/20 flex justify-center items-center gap-1"
                    >
                        <span className="hidden sm:inline">NEXT</span> <span>▶</span>
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="w-full max-w-2xl relative">
                    <input
                        ref={inputRef}
                        type="text"
                        value={tokenInput}
                        onChange={(e) => setTokenInput(e.target.value)}
                        disabled={isSubmitting || (drawDirection === 'up' && currentSequence > 12) || (drawDirection === 'down' && currentSequence < 1)}
                        autoComplete="off"
                        placeholder={
                            (drawDirection === 'up' && currentSequence > 12) || (drawDirection === 'down' && currentSequence < 1)
                                ? "EVENT COMPLETE"
                                : `ENTER TKT # (${drawDirection.toUpperCase()})`
                        }
                        className={`
              w-full bg-void text-4xl sm:text-5xl md:text-8xl font-black font-display text-center tabular-nums 
              py-4 md:py-8 px-2 md:px-4 border-b-4 md:border-b-8 transition-colors duration-200 outline-none
              ${error ? 'text-neon-strike border-neon-strike placeholder-neon-strike/20' : 'text-white border-cyber-success placeholder-mute-slate/20 focus:border-white'}
              ${isSubmitting ? 'opacity-50' : 'opacity-100'}
            `}
                    />
                    {error && (
                        <div className="absolute top-100 mt-4 w-full text-center text-neon-strike font-bold text-xl uppercase tracking-widest bg-neon-strike/10 py-2">
                            WARNING: {error}
                        </div>
                    )}
                </form>
            </div>

            {/* Dash Audit */}
            <div className="bg-void border border-mute-slate/20 p-6">
                <h3 className="font-display uppercase text-mute-slate mb-4 border-b border-mute-slate/20 pb-2">Admin Dashboard Log</h3>
                <div className="space-y-2">
                    {prizes.slice().reverse().map(prize => (
                        <div key={prize.id} className="flex justify-between text-sm py-2 border-b border-surface-raw group hover:bg-surface-raw">
                            <span className="font-mono text-mute-slate w-24">P.{prize.id.padStart(2, '0')}</span>
                            <span className={prize.winner_token ? "text-cyber-success font-bold" : "text-mute-slate"}>
                                {prize.winner_token || "PENDING"}
                            </span>
                            <span className="w-1/3 truncate text-right">
                                {prize.winner_name || "—"}
                            </span>
                            {prize.winner_token && (
                                <div className="ml-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition">
                                    {editModeId === prize.id ? (
                                        <>
                                            <span className="text-neon-strike text-xs uppercase font-bold">Confirm delete?</span>
                                            <button onClick={() => executeEdit(prize.id, prize.winner_token)} className="text-white bg-neon-strike px-2 py-1 text-xs font-bold hover:bg-white hover:text-neon-strike">YES</button>
                                            <button onClick={() => setEditModeId(null)} className="text-mute-slate hover:text-white px-2 py-1 text-xs">NO</button>
                                        </>
                                    ) : (
                                        <button
                                            onClick={() => setEditModeId(prize.id)}
                                            className="text-neon-strike underline font-bold"
                                            disabled={isSubmitting}
                                        >
                                            EDIT
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default OperatorConsole;
