# 🏆 Bumper Prize App

**Bumper Prize App** is a spectacular, real-time, responsive full-stack web application designed for live audience draw events. Featuring an electrifying "Neon Brutalism" aesthetic, it flawlessly synchronizes a public audience grid with a secured operator control panel via Firebase Cloud Firestore.

## ✨ Features

### 🕺 Audience Spectacle View
- **Masonry 12-Slot Grid**: Dynamically scales and organizes prize cards via intelligent responsive CSS grid constraints.
- **Real-time Syncing**: Built on Firebase `onSnapshot` listeners to immediately react when the Operator assigns a winner.
- **Infinite Confetti Particles**: Custom `canvas-confetti` loops creating a continuous particle simulation on new wins.
- **Adaptive 3D Popups**: Massive, responsive winner displays featuring depth-of-field blur backgrounds.
- **High-Energy Animations**: Powered by `framer-motion` for fluid modal scaling and active prize scanner pulses.

### 🎛️ Operator Console
- **Secured Firebase Authentication**: Locks all transactional power behind rigid email/password guardrails.
- **Intelligent Sequence Engine**: Operators can automatically iterate through the prizes (Target: 1 -> Target: 2 -> ...) and the engine intelligently auto-switches directions (Forward vs Backward sequences).
- **Atomic Transactions**: Guarantees token assignments are completely race-condition-free using strict `runTransaction` Firestore logic.
- **Mass CSV Upload**: Effortlessly ingest thousands of tokens with deduplication using the `papaparse` module.
- **Mobile Friendly Console**: The Operator UI elegantly scales down to run perfectly on smartphones during a live stage event.

## 🛠️ Tech Stack & Architecture

- **Frontend Core**: React 19 + Vite + ES Modules
- **State Management**: Zustand
- **Animations**: Framer Motion + Canvas Confetti
- **Styling**: Vanilla CSS Variables + Tailwind CSS (v4)
- **Database Backend**: Firebase Cloud Firestore
- **Deployment**: Firebase Edge Hosting
- **Data Ingestion**: PapaParse (CSV) + Node.js (Admin Script)

## 🚀 Quick Start / Development

### Prerequisites
- Node.js (v18+)
- Firebase CLI (`npm install -g firebase-tools`)

### Installation
1. Clone the repository:
   ```sh
   git clone https://github.com/deepakantony1209/bumper-prize-announce.git
   cd bumper-prize-app
   ```
2. Install dependencies:
   ```sh
   npm install
   ```
3. Boot up the local development server:
   ```sh
   npm run dev
   ```

### Deployment
To push an optimized production build to Firebase hosting:
```sh
npm run build
npx firebase deploy --only hosting
```

## 🔒 Security
All write operations (`event_state`, `participants`, `prizes`) are hard-locked inside `firestore.rules`. Only authenticated Administrators can edit the sequence or assign token numbers, effectively preventing any malicious client manipulation. Audience views are strictly read-only.
