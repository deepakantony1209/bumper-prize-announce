import React, { useState } from 'react';
import Papa from 'papaparse';
import { db } from '../../services/firebase';
import { writeBatch, doc } from 'firebase/firestore';
import { Link } from 'react-router-dom';
import useEventStore from '../../store/eventStore';

const CsvUpload = () => {
    const [file, setFile] = useState(null);
    const [status, setStatus] = useState('');
    const [error, setError] = useState(null);
    const [stats, setStats] = useState({ total: 0, distinct: 0, duplicatesFound: 0 });

    const isAuth = useEventStore(state => state.isAuth);

    const handleFileChange = (e) => {
        setFile(e.target.files[0]);
        setError(null);
    };

    const handleUpload = () => {
        if (!file) {
            setError("Please select a valid CSV file");
            return;
        }

        setStatus('Parsing CSV...');
        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                setStatus('Processing locally...');
                const rows = results.data;

                let localTokenSet = new Set();
                let validRows = [];
                let dupeCount = 0;

                rows.forEach(row => {
                    // Normalizing headers case optionally based on user CSVs. 
                    // Assume user has Token Number, Name, Place/Area/Community
                    const keys = Object.keys(row);
                    const normalize = (str) => String(str).toLowerCase().replace(/[^a-z]/g, '');

                    const tKey = keys.find(k => normalize(k).includes('token')) || keys[0];
                    const nKey = keys.find(k => normalize(k).includes('name')) || keys[1];
                    const cKey = keys.find(k => {
                        const n = normalize(k);
                        return n.includes('place') || n.includes('area') || n.includes('community');
                    }) || keys[2];
                    const pKey = keys.find(k => normalize(k).includes('phone')) || keys[3];

                    const tVal = String(row[tKey] || '').trim();
                    const nVal = String(row[nKey] || '').trim();
                    const cVal = String(row[cKey] || '').trim();
                    const pVal = pKey ? String(row[pKey] || '').trim() : null;

                    if (!tVal || !nVal) return; // Skip invalid

                    if (localTokenSet.has(tVal)) {
                        dupeCount++;
                    } else {
                        localTokenSet.add(tVal);
                        validRows.push({ token: tVal, name: nVal, area: cVal, phone: pVal });
                    }
                });

                setStats({ total: rows.length, distinct: validRows.length, duplicatesFound: dupeCount });

                setStatus('Uploading to Firebase in batches...');

                try {
                    // Firestore batch upload processing (Limits: 500 ops per batch)
                    const CHUNK_SIZE = 450;

                    for (let i = 0; i < validRows.length; i += CHUNK_SIZE) {
                        const chunk = validRows.slice(i, i + CHUNK_SIZE);
                        const batch = writeBatch(db);

                        chunk.forEach(r => {
                            const partRef = doc(db, 'participants', r.token);
                            batch.set(partRef, {
                                name: r.name,
                                community_area: r.area,
                                phone_number: r.phone,
                                has_won: false,
                                updated_at: new Date()
                            }, { merge: true }); // Upsert logic
                        });

                        await batch.commit();
                        setStatus(`Uploaded batch ${Math.floor(i / CHUNK_SIZE) + 1} of ${Math.ceil(validRows.length / CHUNK_SIZE)}`);
                    }

                    setStatus('Upload Complete! All tokens securely saved.');
                    setFile(null);
                } catch (err) {
                    setError(`Upload Error: ${err.message}`);
                    setStatus('');
                }
            },
            error: (err) => {
                setError(`Parse Error: ${err.message}`);
                setStatus('');
            }
        });

    };

    if (!isAuth) {
        return (
            <div className="flex items-center justify-center flex-1">
                <Link to="/admin" className="text-neon-strike underline text-2xl">Requires Admin Access. Login.</Link>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto w-full pt-20">
            <h2 className="font-display font-black text-5xl uppercase text-white mb-2">Ingest Data</h2>
            <p className="text-mute-slate font-display tracking-widest uppercase mb-12">Batch Database Upload</p>

            <div className={`
        border-4 border-dashed p-12 text-center transition-colors
        ${file ? 'border-cyber-success bg-cyber-success/5' : 'border-mute-slate/30 bg-surface-raw hover:border-white/50 cursor-pointer'}
      `}>
                <input
                    type="file"
                    accept=".csv"
                    id="csvUpload"
                    className="hidden"
                    onChange={handleFileChange}
                />
                <label htmlFor="csvUpload" className="cursor-pointer block">
                    {file ? (
                        <div className="text-xl text-cyber-success tracking-widest">{file.name}</div>
                    ) : (
                        <div className="text-mute-slate font-bold tracking-widest text-lg uppercase">
                            Click to Drag & Drop CSV
                        </div>
                    )}
                    <div className="text-sm text-mute-slate/50 mt-4 font-mono">
                        Accepted fields: Token, Name, Area, Phone (Headers auto-detected)
                    </div>
                </label>
            </div>

            <div className="mt-8 flex gap-4">
                <button
                    onClick={handleUpload}
                    disabled={!file || status.includes('Uploading') || status.includes('Parsing')}
                    className="bg-white text-void font-display uppercase tracking-widest font-black py-4 px-8 w-full hover:bg-neon-strike hover:text-white transition-colors disabled:opacity-50"
                >
                    {status.includes('Uploading') || status.includes('Parsing') ? 'Processing...' : 'Merge Database'}
                </button>
                <Link
                    to="/operator"
                    className="bg-transparent border border-mute-slate text-white text-center font-display uppercase tracking-widest font-black py-4 px-8 w-full hover:border-white transition-colors"
                >
                    Return to Console
                </Link>
            </div>

            {status && (
                <div className="mt-8 p-4 bg-cyber-success/10 border border-cyber-success text-cyber-success font-mono font-bold">
                    [SYS LOG]: {status}
                </div>
            )}

            {error && (
                <div className="mt-8 p-4 bg-neon-strike/10 border border-neon-strike text-neon-strike font-mono font-bold">
                    [SYS ERR]: {error}
                </div>
            )}

            {stats.total > 0 && (
                <div className="mt-8 grid grid-cols-3 gap-4 font-mono text-sm border-t-2 border-mute-slate/30 pt-8">
                    <div>
                        <div className="text-mute-slate">Rows Read</div>
                        <div className="text-3xl font-black text-white">{stats.total}</div>
                    </div>
                    <div>
                        <div className="text-mute-slate">Valid Tokens</div>
                        <div className="text-3xl font-black text-cyber-success">{stats.distinct}</div>
                    </div>
                    <div>
                        <div className="text-mute-slate">Dupes Auto-Dropped</div>
                        <div className="text-3xl font-black text-neon-strike">{stats.duplicatesFound}</div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CsvUpload;
