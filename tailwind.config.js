/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // Цвета берутся из CSS-переменных globals.css, чтобы Tailwind и стили страниц совпадали
      colors: {
        ...Object.fromEntries('blue blue-deep blue-pressed sky yellow coral mint bg panel text muted line hero code-bg tip-bg tip-text ok-bg ok-text bad-bg bad-text nav-current-bg nav-current-text step-empty'.split(' ').map(name => [name, 'var(--' + name + ')'])),
        border: 'var(--border)',
        background: 'var(--bg)',
        foreground: 'var(--text)',
        surface: 'var(--surface)',
        primary: {
          DEFAULT: 'var(--primary)',
          foreground: '#ffffff',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)'],
        mono: ['var(--font-mono)'],
      },
    },
  },
  plugins: [],
};
