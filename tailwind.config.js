/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // The values live in globals.css (:root), because each season has its own set.
      colors: {
        cream: '#FFFFFF',
        sand: '#FFFFFF',
        forest: { DEFAULT: 'rgb(var(--c-forest) / <alpha-value>)', dark: 'rgb(var(--c-forest-dark) / <alpha-value>)' },
        sage: { DEFAULT: 'rgb(var(--c-sage) / <alpha-value>)', dark: 'rgb(var(--c-sage-dark) / <alpha-value>)', light: 'rgb(var(--c-sage-light) / <alpha-value>)' },
        sun: { DEFAULT: 'rgb(var(--c-sun) / <alpha-value>)', dark: 'rgb(var(--c-sun-dark) / <alpha-value>)', text: 'rgb(var(--c-sun-text) / <alpha-value>)' },
        mist: 'rgb(var(--c-mist) / <alpha-value>)',
        navy: 'rgb(var(--c-forest) / <alpha-value>)',
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        muted: 'rgb(var(--c-muted) / <alpha-value>)',
        // Black in the usual look, the darkest colour of the season otherwise.
        strong: 'rgb(var(--c-strong) / <alpha-value>)',
        leaf: 'rgb(var(--c-leaf) / <alpha-value>)',
        meat: 'rgb(var(--c-sun-text) / <alpha-value>)',
      },
      // White as a surface is the paper of the season. White as text stays white.
      backgroundColor: { white: 'rgb(var(--c-ground) / <alpha-value>)', cream: 'rgb(var(--c-ground) / <alpha-value>)', sand: 'rgb(var(--c-ground) / <alpha-value>)' },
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
