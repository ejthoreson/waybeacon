/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        wb: {
          bg: 'var(--wb-bg)',
          card: 'var(--wb-card)',
          ink: 'var(--wb-ink)',
          muted: 'var(--wb-muted)',
          brand: 'var(--wb-brand)',
          brandDeep: 'var(--wb-brand-deep)',
          accent: 'var(--wb-accent)',
          border: 'var(--wb-border)',
          pill: 'var(--wb-pill)',
        },
      },
      fontFamily: {
        heading: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        body: ['"Atkinson Hyperlegible"', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
