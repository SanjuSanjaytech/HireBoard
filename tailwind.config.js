/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#eff5ff',
          100: '#dbe8ff',
          200: '#bfd5ff',
          300: '#91b9ff',
          400: '#6095ff',
          500: '#3b76f6',
          600: '#245be8',
          700: '#1d49c5',
          800: '#1d3fa0',
          900: '#1e397e',
        },
        cobalt: {
          50: '#eff5ff',
          100: '#dbe8ff',
          200: '#bfd5ff',
          300: '#91b9ff',
          400: '#6095ff',
          500: '#3b76f6',
          600: '#245be8',
          700: '#1d49c5',
          800: '#1d3fa0',
          900: '#1e397e',
        },
        accent: { 400: '#ffb785', 500: '#f48a55', 600: '#dc653a' },
      },
      boxShadow: {
        panel: '0 10px 30px rgba(23, 37, 72, 0.06)',
        float: '0 18px 44px rgba(16, 24, 48, 0.18)',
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
