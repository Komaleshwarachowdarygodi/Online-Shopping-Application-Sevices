/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#12151B',
        charcoal: '#161A20',
        surface: '#1C2129',
        'surface-elevated': '#222832',
        'border-subtle': '#2D3542',
        'input-bg': '#233142',
        'input-focus': '#27384B',
        gold: '#F5D51E',
        'gold-hover': '#FACC15',
        'gold-ink': '#111419',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 20px 50px -24px rgba(0, 0, 0, 0.75)',
        gold: '0 10px 30px -10px rgba(245, 213, 30, 0.35)',
      },
    },
  },
  plugins: [],
};
