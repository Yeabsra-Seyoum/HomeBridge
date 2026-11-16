import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EEF4FB',
          500: '#2F6FB5',
          700: '#1F4E8C',
          900: '#0B2545',
        },
      },
    },
  },
  plugins: [require('daisyui')],
};

export default config;
