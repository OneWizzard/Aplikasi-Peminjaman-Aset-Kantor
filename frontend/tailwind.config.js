/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F6F5F1',
        surface: '#FFFFFF',
        raised: '#EFEDE7',
        ink: {
          DEFAULT: '#1A1917',
          secondary: '#57534E',
          muted: '#757068',
        },
        line: {
          DEFAULT: 'rgba(26, 25, 23, 0.08)',
          strong: 'rgba(26, 25, 23, 0.16)',
        },
        accent: {
          DEFAULT: '#1B5E4A',
          hover: '#154B3B',
          soft: '#E8F1ED',
        },
        sem: {
          warn: '#9A5B13',
          warnSoft: '#FBF4EA',
          danger: '#B42318',
          dangerSoft: '#FDF3F2',
        },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(26, 25, 23, 0.04)',
        modal: '0 12px 32px rgba(26, 25, 23, 0.12)',
      },
    },
  },
  plugins: [],
};
