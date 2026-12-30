/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        'bg-deep': 'var(--bg-deep)',
        surface: 'var(--surface)',
        'surface-solid': 'var(--surface-solid)',
        'surface-raised': 'var(--surface-raised)',
        'surface-hover': 'var(--surface-hover)',
        line: 'var(--line)',
        'line-strong': 'var(--line-strong)',
        ink: {
          DEFAULT: 'rgb(var(--text-rgb) / <alpha-value>)',
          2: 'rgb(var(--text-2-rgb) / <alpha-value>)',
          3: 'rgb(var(--text-3-rgb) / <alpha-value>)',
        },
        accent: {
          DEFAULT: 'rgb(var(--accent-rgb) / <alpha-value>)',
          fill: 'var(--accent-fill)',
          ink: 'var(--accent-ink)',
          soft: 'var(--accent-soft)',
        },
        safety: 'rgb(var(--safety-rgb) / <alpha-value>)',
        target: 'rgb(var(--target-rgb) / <alpha-value>)',
        reach: 'rgb(var(--reach-rgb) / <alpha-value>)',
        danger: 'rgb(var(--danger-rgb) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        display: [
          'clamp(3.5rem, 9vw, 7.5rem)',
          { lineHeight: '0.82', letterSpacing: '-0.06em', fontWeight: '700' },
        ],
        'display-sm': [
          'clamp(2.25rem, 5vw, 4rem)',
          { lineHeight: '0.86', letterSpacing: '-0.055em', fontWeight: '700' },
        ],
        section: [
          'clamp(1.75rem, 3.2vw, 2.75rem)',
          { lineHeight: '0.94', letterSpacing: '-0.045em', fontWeight: '600' },
        ],
      },
      borderRadius: {
        sm: '0px',
        md: '0px',
        lg: '0px',
        xl: '0px',
        '2xl': '0px',
        '3xl': '0px',
      },
      boxShadow: {
        panel: 'none',
        float: '0 24px 80px -40px rgba(0, 0, 0, 0.9)',
      },
      maxWidth: {
        '8xl': '88rem',
      },
    },
  },
  plugins: [],
};
