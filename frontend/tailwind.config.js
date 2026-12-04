/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Theme colors are RGB channel CSS variables so admin changes apply live
        // and Tailwind opacity modifiers (e.g. bg-sabz/20) keep working.
        sabz: {
          DEFAULT: 'rgb(var(--sabz) / <alpha-value>)',
          dark: 'rgb(var(--sabz-dark) / <alpha-value>)',
          light: 'rgb(var(--sabz-light) / <alpha-value>)',
          50: 'rgb(var(--sabz-50) / <alpha-value>)',
          100: 'rgb(var(--sabz-100) / <alpha-value>)',
          600: 'rgb(var(--sabz-600) / <alpha-value>)',
          700: 'rgb(var(--sabz-700) / <alpha-value>)',
          800: 'rgb(var(--sabz-800) / <alpha-value>)',
        },
        haldi: {
          DEFAULT: 'rgb(var(--haldi) / <alpha-value>)',
          soft: 'rgb(var(--haldi-soft) / <alpha-value>)',
          dark: 'rgb(var(--haldi-dark) / <alpha-value>)',
        },
        mirch: 'rgb(var(--mirch) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        canvas: 'rgb(var(--canvas) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        body: ['Manrope', 'system-ui', 'sans-serif'],
        urdu: ['"Noto Nastaliq Urdu"', 'serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(23,48,31,0.04), 0 8px 24px rgba(23,48,31,0.04)',
        soft: '0 2px 12px rgba(14,107,59,0.08)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [],
};
