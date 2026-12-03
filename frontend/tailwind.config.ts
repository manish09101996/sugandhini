import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        emerald: {
          brand: '#003B1F',
          deep: '#002815',
          soft: '#0A5430',
        },
        gold: {
          brand: '#D4A72C',
          light: '#E8C868',
          muted: '#B88918',
        },
        cream: {
          brand: '#FFF9E9',
          warm: '#F7EED6',
          card: '#FFFCF4',
        },
        charcoal: {
          brand: '#1F2A22',
          muted: '#4A594E',
        },
      },
      fontFamily: {
        serif: ['var(--font-cormorant)', 'Georgia', 'serif'],
        sans: ['var(--font-plus-jakarta)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        luxury: '0 14px 40px -12px rgba(0, 59, 31, 0.14)',
        gold: '0 8px 28px -8px rgba(212, 167, 44, 0.35)',
      },
      backgroundImage: {
        'gold-gradient': 'linear-gradient(135deg, #D4A72C 0%, #EBD17E 50%, #C2911C 100%)',
        'emerald-gradient': 'linear-gradient(135deg, #003B1F 0%, #064E2B 55%, #002815 100%)',
      },
    },
  },
  plugins: [],
};

export default config;
