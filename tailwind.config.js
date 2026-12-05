/** @type {import('tailwindcss').Config} */
export default {
  content: ['./popup.html', './offscreen.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Inter',
          '"Noto Sans Arabic"',
          'Roboto',
          'sans-serif',
        ],
        mono: ['"SF Mono"', '"Cascadia Code"', 'Consolas', 'monospace'],
      },
      boxShadow: {
        studio: '0 8px 32px rgba(0, 0, 0, 0.28)',
        'studio-sm': '0 2px 12px rgba(0, 0, 0, 0.14)',
        glow: '0 0 24px var(--chill-accent-glow)',
      },
    },
  },
  plugins: [],
};
