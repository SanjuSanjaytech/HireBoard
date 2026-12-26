/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Georgia', 'Cambria', 'Times New Roman', 'serif'],
      },
      colors: {
        brand: {
          50: '#f1f5e7',
          100: '#e5edcf',
          200: '#d3e0ad',
          300: '#bad17e',
          400: '#a0bd57',
          500: '#809b3f',
          600: '#617a36',
          700: '#49602e',
          800: '#3b4d29',
          900: '#303f24',
        },
        cobalt: {
          50: '#f1f5e7',
          100: '#e5edcf',
          200: '#d3e0ad',
          300: '#bad17e',
          400: '#a0bd57',
          500: '#809b3f',
          600: '#617a36',
          700: '#49602e',
          800: '#3b4d29',
          900: '#303f24',
        },
        accent: { 400: '#bad17e', 500: '#809b3f', 600: '#617a36' },
      },
      boxShadow: {
        panel: '0 14px 38px rgba(16, 24, 40, 0.07)',
        float: '0 24px 60px rgba(10, 18, 38, 0.16)',
      },
      animation: {
        'fade-in': 'fadeIn 0.22s ease-out',
        'slide-up': 'slideUp 0.24s ease-out',
      },
      keyframes: {
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        slideUp: { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
      },
    },
  },
  plugins: [],
}
