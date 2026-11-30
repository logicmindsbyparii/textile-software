/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Cool greige neutrals (unbleached cotton, slightly cooled toward the teal)
        bg: '#F2F4F3',
        surface: '#FFFFFF',
        border: '#DEE3E1',
        'border-strong': '#C5CECB',
        'text-main': '#13222A',
        'text-muted': '#5A6970',
        // Peacock-teal dyed thread
        primary: '#0C4A57',
        'primary-hover': '#083A45',
        'primary-light': '#E6EFF0',
        // Loom panel (sidebar) and zari gold thread
        loom: '#0A3540',
        'loom-deep': '#072A33',
        zari: '#D4AD5B',
        // Status colours, tuned for 4.5:1 text contrast on white
        accent: '#9C6B17',
        success: '#17714A',
        danger: '#B42318',
        info: '#2A5DA8',
        'table-header': '#F5F7F6',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Segoe UI', 'Roboto', 'Arial', 'sans-serif'],
        display: ['"Bricolage Grotesque"', '"Plus Jakarta Sans"', 'Segoe UI', 'sans-serif'],
      },
      fontSize: {
        xs: ['13px', '18px'],
        sm: ['14px', '20px'],
        base: ['16px', '24px'],
        lg: ['17px', '26px'],
        xl: ['20px', '28px'],
        '2xl': ['22px', '30px'],
        '3xl': ['26px', '34px'],
      },
      // Variable font: soften the old 600/700/800 ladder so screens feel calmer
      fontWeight: {
        semibold: '560',
        bold: '640',
        extrabold: '720',
      },
      boxShadow: {
        xs: '0 1px 2px rgba(19, 34, 42, 0.05)',
        soft: '0 1px 2px rgba(19, 34, 42, 0.04), 0 2px 6px -2px rgba(19, 34, 42, 0.06)',
        card: '0 1px 2px rgba(19, 34, 42, 0.04), 0 10px 28px -10px rgba(19, 34, 42, 0.16)',
        lift: '0 2px 6px rgba(19, 34, 42, 0.06), 0 24px 48px -16px rgba(19, 34, 42, 0.28)',
        btn: 'inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 1px 2px rgba(19, 34, 42, 0.20)',
      },
      borderRadius: {
        DEFAULT: '10px',
        card: '14px',
        sheet: '18px',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'pop-in': {
          from: { opacity: '0', transform: 'translateY(6px) scale(0.985)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'slide-down': {
          from: { opacity: '0', transform: 'translateY(-10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 160ms ease-out',
        'pop-in': 'pop-in 200ms cubic-bezier(0.2, 0.8, 0.2, 1)',
        'slide-down': 'slide-down 240ms cubic-bezier(0.2, 0.8, 0.2, 1)',
      },
    },
  },
  plugins: [],
};
