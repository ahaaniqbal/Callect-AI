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
      fontFamily: {
        sans:    ['Geist', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono:    ['"Geist Mono"', 'JetBrains Mono', 'ui-monospace', 'monospace'],
        display: ['Gambarino', 'Georgia', 'serif'],
      },
      letterSpacing: {
        tightest: '-0.04em',
      },
      colors: {
        // AlignUI semantic tokens
        bg: {
          'white-0':     'var(--bg-white-0)',
          'weak-50':     'var(--bg-weak-50)',
          'soft-200':    'var(--bg-soft-200)',
          'sub-300':     'var(--bg-sub-300)',
          'surface-800': 'var(--bg-surface-800)',
          'strong-950':  'var(--bg-strong-950)',
        },
        text: {
          'strong-950':   'var(--text-strong-950)',
          'sub-600':      'var(--text-sub-600)',
          'soft-400':     'var(--text-soft-400)',
          'disabled-300': 'var(--text-disabled-300)',
          'white-0':      'var(--text-white-0)',
        },
        stroke: {
          'white-0':     'var(--stroke-white-0)',
          'soft-200':    'var(--stroke-soft-200)',
          'sub-300':     'var(--stroke-sub-300)',
          'strong-950':  'var(--stroke-strong-950)',
        },
        primary: {
          base:    'var(--primary-base)',
          darker:  'var(--primary-darker)',
          dark:    'var(--primary-dark)',
          light:   'var(--primary-light)',
          lighter: 'var(--primary-lighter)',
        },
        success: {
          base:    'var(--success-base)',
          light:   'var(--success-light)',
          lighter: 'var(--success-lighter)',
          dark:    'var(--success-dark)',
          darker:  'var(--success-darker)',
        },
        error: {
          base:    'var(--error-base)',
          light:   'var(--error-light)',
          lighter: 'var(--error-lighter)',
          dark:    'var(--error-dark)',
          darker:  'var(--error-darker)',
        },
        warning: {
          base:    'var(--warning-base)',
          light:   'var(--warning-light)',
          lighter: 'var(--warning-lighter)',
          dark:    'var(--warning-dark)',
          darker:  'var(--warning-darker)',
        },
        information: {
          base:    'var(--information-base)',
          light:   'var(--information-light)',
          lighter: 'var(--information-lighter)',
        },
        feature: {
          base:    'var(--feature-base)',
          lighter: 'var(--feature-lighter)',
        },
        // Legacy 'brand' alias → primary green so old `bg-brand-500` etc. stays consistent
        brand: {
          50:  '#E8FAF0',
          100: '#DFFAEA',
          200: '#C2F5D4',
          300: '#84EBA9',
          400: '#47E07F',
          500: '#1FC16B',
          600: '#1DAF61',
          700: '#176C3F',
          800: '#1A5733',
          900: '#1A4029',
          950: '#0E2118',
        },
      },
      borderRadius: {
        DEFAULT: '0.5rem',
        sm: '0.375rem',
        md: '0.5rem',
        lg: '0.625rem',
        xl: '0.75rem',
        '2xl': '1rem',
      },
      boxShadow: {
        'button':   '0 1px 2px 0 rgba(14,18,27,0.06)',
        'card':     '0 1px 2px 0 rgba(14,18,27,0.04)',
        'regular':  '0 6px 10px 0 rgba(14,18,27,0.06)',
        'medium':   '0 16px 32px -12px rgba(14,18,27,0.10)',
        'focus':    '0 0 0 3px rgba(31,193,107,0.16)',
      },
      animation: {
        'fade-in':  'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        'pulse-dot':'pulseDot 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn:  { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(6px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        pulseDot:{ '0%, 100%': { opacity: '1' }, '50%': { opacity: '0.45' } },
      },
    },
  },
  plugins: [],
}
