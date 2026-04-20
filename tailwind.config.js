/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Syne"', 'sans-serif'],
        body: ['"DM Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        brand: {
          50:  '#f0f4ff',
          100: '#e0e9ff',
          200: '#c7d6fe',
          300: '#a5b8fc',
          400: '#8094f8',
          500: '#6171f1',
          600: '#4d52e5',
          700: '#4041ca',
          800: '#3536a3',
          900: '#2f3081',
          950: '#1c1d4e',
        },
        surface: {
          0:   '#ffffff',
          50:  '#f8f8fc',
          100: '#f1f1f8',
          200: '#e4e4f0',
          300: '#d0d0e4',
          400: '#a8a8c8',
          500: '#7878a0',
          600: '#555578',
          700: '#3a3a58',
          800: '#252540',
          900: '#14142e',
          950: '#0a0a1a',
        },
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      boxShadow: {
        'card': '0 0 0 1px rgba(65,65,180,0.08), 0 2px 8px rgba(65,65,180,0.06)',
        'card-hover': '0 0 0 1px rgba(65,65,180,0.15), 0 8px 24px rgba(65,65,180,0.12)',
        'modal': '0 24px 80px rgba(20,20,46,0.24)',
        'glow': '0 0 40px rgba(97,113,241,0.25)',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease forwards',
        'slide-up': 'slideUp 0.4s ease forwards',
        'slide-in': 'slideIn 0.3s ease forwards',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(16px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        slideIn: { from: { opacity: '0', transform: 'translateX(-12px)' }, to: { opacity: '1', transform: 'translateX(0)' } },
        pulseSoft: { '0%,100%': { opacity: '1' }, '50%': { opacity: '0.6' } },
      },
    },
  },
  plugins: [],
}
