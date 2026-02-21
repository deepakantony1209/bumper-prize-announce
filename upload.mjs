import fs from 'fs';
import Papa from 'papaparse';
import { initializeApp } from "firebase/app";
import { getFirestore, writeBatch, doc } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyClAGm0z58JgqhV7HlxWG_4uIBmVmQU0Y4",
    authDomain: "bumper-prize-5a896.firebaseapp.com",
    projectId: "bumper-prize-5a896",
    storageBucket: "bumper-prize-5a896.firebasestorage.app",
    messagingSenderId: "793188897422",
    appId: "1:793188897422:web:0914b459deb29a8151efdf"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const csvFilePath = 'c:\\Users\\Deepak Antony\\Downloads\\Bumper Prize\\data.csv';

console.log('Reading CSV from:', csvFilePath);

const fileContent = fs.readFileSync(csvFilePath, 'utf8');

Papa.parse(fileContent, {
    header: true,
    skipEmptyLines: true,
    complete: async (results) => {
        const rows = results.data;
        console.log(`Parsed ${rows.length} rows. Uploading to Firestore...`);

        let validRows = [];
        let localTokenSet = new Set();
        let dupeCount = 0;

        rows.forEach(row => {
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

        console.log(`Valid distinct tokens: ${validRows.length}. Duplicates dropped: ${dupeCount}.`);

        try {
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
                    }, { merge: true });
                });

                await batch.commit();
                console.log(`Uploaded batch ${Math.floor(i / CHUNK_SIZE) + 1} of ${Math.ceil(validRows.length / CHUNK_SIZE)}`);
            }
            console.log('✅ Upload Complete! All tokens securely saved.');
            process.exit(0);
        } catch (err) {
            console.error('❌ Upload Error:', err);
            process.exit(1);
        }
    }
});
