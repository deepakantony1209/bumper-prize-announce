import React, { useState, useEffect } from 'react';
import { auth } from '../../services/firebase';
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import { Link, useNavigate } from 'react-router-dom';
import useEventStore from '../../store/eventStore';

const AdminLogin = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const isAuth = useEventStore(state => state.isAuth);
    const setAuth = useEventStore(state => state.setAuth);
    const navigate = useNavigate();

    useEffect(() => {
        const unsub = onAuthStateChanged(auth, (user) => {
            setAuth(!!user);
        });
        return () => unsub();
    }, [setAuth]);

    const handleLogin = async (e) => {
        e.preventDefault();
        try {
            await signInWithEmailAndPassword(auth, email, password);
            navigate('/operator');
        } catch (err) {
            setError("Invalid Credentials. Access Denied.");
        }
    };

    const handleLogout = async () => {
        await signOut(auth);
    };

    if (isAuth) {
        return (
            <div className="flex flex-col items-center justify-center flex-1 h-full max-w-md mx-auto w-full text-center">
                <h2 className="text-cyber-success font-display font-black text-4xl mb-4">ACCESS GRANTED</h2>
                <div className="flex gap-4 w-full">
                    <Link to="/operator" className="flex-1 py-4 border border-cyber-success bg-cyber-success/10 hover:bg-cyber-success hover:text-void font-bold">ENTER CONSOLE</Link>
                    <button onClick={handleLogout} className="flex-1 py-4 border border-neon-strike text-neon-strike hover:bg-neon-strike hover:text-white font-bold">TERMINATE</button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex items-center justify-center flex-1 h-full">
            <div className="bg-surface-raw border border-mute-slate/30 p-12 max-w-md w-full">
                <h2 className="font-display font-black text-4xl uppercase text-white mb-2 tracking-widest">Operator Auth</h2>
                <p className="text-mute-slate uppercase font-mono text-sm mb-8 border-b border-mute-slate/20 pb-4">Secure Terminal Login</p>

                <form onSubmit={handleLogin} className="flex flex-col gap-6">
                    <input
                        type="email"
                        placeholder="ADMIN EMAIL"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="bg-void border-b-2 border-mute-slate focus:border-white w-full py-4 text-xl tracking-widest text-white outline-none font-mono"
                    />
                    <input
                        type="password"
                        placeholder="PASSWORD"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="bg-void border-b-2 border-mute-slate focus:border-white w-full py-4 text-xl tracking-widest text-white outline-none font-mono"
                    />

                    {error && <div className="text-neon-strike font-mono text-sm uppercase">{error}</div>}

                    <button
                        type="submit"
                        className="bg-white text-void font-display font-black uppercase text-2xl py-4 mt-4 hover:bg-neon-strike hover:text-white transition-colors tracking-[0.2em]"
                    >
                        Authenticate
                    </button>
                </form>
            </div>
        </div>
    );
};

export default AdminLogin;
