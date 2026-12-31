/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{js,jsx}',
    './src/components/**/*.{js,jsx}',
    './src/game/**/*.{js,jsx}',
    './src/data/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-fredoka)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-nunito)', 'system-ui', 'sans-serif'],
      },
      colors: {
        brick: {
          sky: '#38bdf8',
          gold: '#facc15',
          emerald: '#10b981',
          coral: '#fb7185',
          slate: '#0f172a',
        },
      },
      boxShadow: {
        game: '0 6px 0 rgba(15, 23, 42, 0.45)',
        'game-sm': '0 3px 0 rgba(15, 23, 42, 0.4)',
        glow: '0 0 20px rgba(56, 189, 248, 0.45)',
      },
      keyframes: {
        popIn: {
          '0%': { opacity: '0', transform: 'scale(0.92) translateY(8px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        'pop-in': 'popIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'float-slow': 'floatSlow 3s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
