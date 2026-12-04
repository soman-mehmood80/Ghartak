/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        sabz: {
          DEFAULT: '#0E6B3B',
          dark: '#08381F',
          light: '#E8F3EC',
          50: '#F1F8F4',
          100: '#DDEFE3',
          600: '#0E6B3B',
          700: '#0B5630',
          800: '#08381F',
        },
        haldi: {
          DEFAULT: '#F2B705',
          soft: '#FFF8E1',
          dark: '#B88900',
        },
        mirch: '#D7392B',
        ink: '#17301F',
        muted: '#5C6B61',
        canvas: '#F6F8F4',
        line: '#E5ECD9',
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
