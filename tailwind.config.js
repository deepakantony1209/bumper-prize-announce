/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'void': 'var(--color-void)',
        'surface-raw': 'var(--color-surface-raw)',
        'neon-strike': 'var(--color-neon-strike)',
        'cyber-success': 'var(--color-cyber-success)',
        'text-hero': 'var(--color-text-hero)',
        'mute-slate': 'var(--color-mute-slate)'
      },
      fontFamily: {
        display: ['"Cabinet Grotesk"', 'Oswald', 'sans-serif'],
        body: ['"General Sans"', 'Satoshi', 'sans-serif']
      },
      backgroundImage: {
        'noise': "url('/noise.png')",
      }
    },
  },
  plugins: [],
}
