import { create } from 'zustand';
import { collection, doc, onSnapshot, getDoc } from 'firebase/firestore';
import { db } from '../services/firebase';

const useEventStore = create((set, get) => ({
    prizes: [],
    currentSequence: 1,
    drawDirection: 'up', // 'up' or 'down'
    isActive: false,
    popupState: { isOpen: false, winnerData: null },
    isAuth: false,

    // Real-time listener for Prizes
    // Keep track of previous state to detect new winners
    listenToPrizes: () => {
        const prizesRef = collection(db, 'prizes');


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

        // Default 12 empty prizes if database is empty initially
        const initialPrizes = PRIZE_LIST.map((name, i) => ({
            id: String(i + 1),
            prize_name: name,
            winner_token: null,
            winner_name: null,
            winner_area: null
        }));

        return onSnapshot(prizesRef, (snapshot) => {
            if (snapshot.empty) {
                set({ prizes: initialPrizes });
                return;
            }

            let updatedPrizes = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            // If we have fewer than 12 prizes (due to a partial database), fill in the blanks
            if (updatedPrizes.length < 12) {
                updatedPrizes = initialPrizes.map(initialPrize => {
                    const found = updatedPrizes.find(p => p.id === initialPrize.id);
                    return found || initialPrize;
                });
            }

            updatedPrizes.sort((a, b) => parseInt(a.id) - parseInt(b.id));

            // Detect new winners across all clients
            const currentPrizes = get().prizes;
            if (currentPrizes.length > 0) {
                updatedPrizes.forEach(newPrize => {
                    const oldPrize = currentPrizes.find(p => p.id === newPrize.id);
                    // If a winner_token suddenly appeared where there wasn't one before
                    if (oldPrize && !oldPrize.winner_token && newPrize.winner_token) {
                        set({
                            popupState: {
                                isOpen: true,
                                winnerData: {
                                    token: newPrize.winner_token,
                                    name: newPrize.winner_name,
                                    area: newPrize.winner_area,
                                    prizeSequence: newPrize.id
                                }
                            }
                        });
                    }
                });
            }

            set({ prizes: updatedPrizes });
        });
    },

    // Real-time listener for Configuration (current sequence)
    listenToConfig: () => {
        const configRef = doc(db, 'config', 'event_state');

        return onSnapshot(configRef, (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.data();
                set({
                    currentSequence: data.current_sequence || 1,
                    drawDirection: data.draw_direction || 'up',
                    isActive: data.is_active ?? true
                });
            } else {
                set({ currentSequence: 1, drawDirection: 'up', isActive: true });
            }
        });
    },

    // Trigger celebration popup
    triggerCelebration: (winnerData) => set({ popupState: { isOpen: true, winnerData } }),

    // Close the popup
    closePopup: () => set({ popupState: { isOpen: false, winnerData: null } }),

    // Set Auth state
    setAuth: (status) => set({ isAuth: status })
}));

export default useEventStore;
