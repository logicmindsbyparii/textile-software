/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: '#F6F7F9',
        surface: '#FFFFFF',
        border: '#E2E5EA',
        'text-main': '#1B2430',
        'text-muted': '#5B6674',
        primary: '#0F5C6E',
        'primary-hover': '#0B4856',
        'primary-light': '#E6F2F4',
        accent: '#C77700',
        success: '#18794E',
        danger: '#B3261E',
        info: '#2B6CB0',
        'table-header': '#EEF1F4',
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Segoe UI', 'Roboto', 'Arial', 'sans-serif'],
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
      boxShadow: {
        soft: '0 2px 8px rgba(27, 36, 48, 0.05)',
        card: '0 4px 12px rgba(27, 36, 48, 0.07)',
      },
      borderRadius: {
        DEFAULT: '10px',
        card: '12px',
      },
    },
  },
  plugins: [],
};
