/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FFFFFF',
        sand: '#FFFFFF',
        forest: { DEFAULT: '#1F3D2B', dark: '#14291D' },
        sage: { DEFAULT: '#8FA68A', dark: '#4A634C', light: '#D2DDD3' },
        sun: { DEFAULT: '#E5A924', dark: '#C98F12', text: '#8A5D00' },
        mist: '#5A7A6F',
        navy: '#1F3D2B',
        ink: '#18291E',
        muted: '#4D6153',
        leaf: '#2E6F40',
        meat: '#8A5D00',
      },
      fontFamily: {
        // Headings use the serif (see "Headings" in globals.css); numbers, labels and copy use Inter
        serif: ['"Crimson Text"', 'Georgia', '"Times New Roman"', 'serif'],
        display: ['Inter', '-apple-system', '"Helvetica Neue"', 'Arial', 'sans-serif'],
        body: ['Inter', '-apple-system', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        warm: '0 14px 34px -16px rgba(47,74,58,.35)',
        soft: '0 6px 18px -8px rgba(47,74,58,.25)',
      },
    },
  },
  plugins: [],
}
