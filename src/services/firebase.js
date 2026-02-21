import { initializeApp } from "firebase/app";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { getAuth, connectAuthEmulator } from "firebase/auth";

// Your web app's Firebase configuration
// REPLACE WITH YOUR ACTUAL FIREBASE CONFIG
const firebaseConfig = {
    apiKey: "AIzaSyClAGm0z58JgqhV7HlxWG_4uIBmVmQU0Y4",
    authDomain: "bumper-prize-5a896.firebaseapp.com",
    projectId: "bumper-prize-5a896",
    storageBucket: "bumper-prize-5a896.firebasestorage.app",
    messagingSenderId: "793188897422",
    appId: "1:793188897422:web:0914b459deb29a8151efdf"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);
export const auth = getAuth(app);

// To use emulators in dev:
// if (window.location.hostname === "localhost") {
//   connectFirestoreEmulator(db, 'localhost', 8080);
//   connectAuthEmulator(auth, 'http://localhost:9099');
// }
