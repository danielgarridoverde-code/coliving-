import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    container: {
      center: true,
      padding: '1.5rem',
      screens: { '2xl': '1400px' },
    },
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        success: {
          DEFAULT: 'hsl(var(--success))',
          foreground: 'hsl(var(--success-foreground))',
        },
        warning: {
          DEFAULT: 'hsl(var(--warning))',
          foreground: 'hsl(var(--warning-foreground))',
        },
        // LoLô Brand tokens
        lolo: {
          navy:        '#1F3A5F',   // brand primary
          teal:        '#5BAA9D',   // brand CTA
          'teal-dark': '#3D8C81',
          'teal-bg':   'rgba(91,170,157,.10)',
          terra:       '#E07A5F',   // brand accent
          'terra-bg':  'rgba(224,122,95,.10)',
          beige:       '#F8F6F2',   // ← warm off-white (Design Bible: architectural materials)
          'beige-dark':'#EDE9E3',   // ← warm hover state
          card:        '#FFFFFF',
          // Text hierarchy — Apple HIG
          text1:       '#1D1D1F',   // primary (Apple near-black)
          text2:       '#6E6E73',   // secondary
          text3:       '#AEAEB2',   // tertiary
          text4:       '#C7C7CC',   // disabled
          // Status
          green:       '#28A745',
          'green-bg':  'rgba(40,167,69,.10)',
          red:         '#D94F3D',
          'red-bg':    'rgba(217,79,61,.10)',
          orange:      '#E07A5F',
          'orange-bg': 'rgba(224,122,95,.10)',
          // Borders — neutral (Apple)
          border:      'rgba(0,0,0,.07)',
          'border-md': 'rgba(0,0,0,.12)',
        },
        // iOS tokens — mantenidos para backward compatibility
        ios: {
          bg: '#F5F5F7',
          elevated: '#FFFFFF',
          fill: '#EFEFF4',
          label1: '#1C1C1E',
          label2: '#636366',
          label3: '#AEAEB2',
          label4: '#C7C7CC',
          green: '#34C759',
          'green-bg': '#E8F8EC',
          red: '#FF3B30',
          'red-bg': '#FFF0EF',
          blue: '#007AFF',
          'blue-bg': '#EBF3FF',
          orange: '#FF9500',
          'orange-bg': '#FFF5E6',
          purple: '#AF52DE',
          'purple-bg': '#EDE7F6',
          teal: '#30B0C7',
        },
      },
      fontFamily: {
        sans: ['"Poppins"', 'Inter', 'system-ui', '-apple-system', '"SF Pro Display"', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
        xl: '16px',
        '2xl': '20px',
        '3xl': '24px',
      },
      boxShadow: {
        // Apple — pure neutral shadows
        'lolo-sm':    '0px 1px 3px rgba(0,0,0,.06), 0px 0px 1px rgba(0,0,0,.04)',
        'lolo-md':    '0px 4px 16px rgba(0,0,0,.08), 0px 1px 4px rgba(0,0,0,.04)',
        'lolo-lg':    '0px 12px 40px rgba(0,0,0,.12), 0px 2px 8px rgba(0,0,0,.06)',
        'lolo-modal': '0px 24px 64px rgba(0,0,0,.18)',
        'ios-sm':     '0px 1px 2px rgba(0,0,0,.04), 0px 0px 1px rgba(0,0,0,.06)',
        'ios-md':     '0px 4px 12px rgba(0,0,0,.08), 0px 1px 3px rgba(0,0,0,.06)',
        'ios-lg':     '0px 20px 40px rgba(0,0,0,.12), 0px 4px 12px rgba(0,0,0,.06)',
        'ios-modal':  '0px 24px 64px rgba(0,0,0,.18)',
        'ios-nav':    '0px 0.5px 0px rgba(0,0,0,.12)',
      },
      fontSize: {
        '11': ['11px', { lineHeight: '14px' }],
        '13': ['13px', { lineHeight: '18px' }],
        '15': ['15px', { lineHeight: '20px' }],
        '17': ['17px', { lineHeight: '22px' }],
        '22': ['22px', { lineHeight: '28px' }],
        '28': ['28px', { lineHeight: '34px' }],
        '30': ['30px', { lineHeight: '36px' }],
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'bounce-in': {
          '0%': { transform: 'scale(0)', opacity: '0' },
          '60%': { transform: 'scale(1.2)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.5s linear infinite',
        'bounce-in': 'bounce-in 0.3s forwards',
        'fade-up': 'fade-up 0.4s ease-out forwards',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};

export default config;
