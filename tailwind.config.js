/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      fontFamily: {
        'mono': ['VT323', 'Share Tech Mono', 'Courier New', 'monospace'],
        'pixel': ['VT323', 'monospace'],
      },
      colors: {
        'terminal': {
          'bg': '#1a1a1a',
          'text': '#ffb000',
          'accent': '#ff8c00',
          'error': '#ff6b6b',
          'success': '#00d4aa',
          'warning': '#ffa726',
          'border': '#404040',
          'muted': '#888888',
        },
        'pixel': {
          'red': '#ff0000',
          'green': '#00ff00',
          'blue': '#0000ff',
          'yellow': '#ffff00',
          'cyan': '#00ffff',
          'magenta': '#ff00ff',
          'white': '#ffffff',
          'gray': '#808080',
        }
      },
      animation: {
        'typewriter': 'typewriter 2s steps(40) 1s 1 normal both',
        'blink': 'blink 1s infinite',
      },
      keyframes: {
        typewriter: {
          'from': { width: '0' },
          'to': { width: '100%' }
        },
        blink: {
          '0%, 50%': { opacity: '1' },
          '51%, 100%': { opacity: '0' }
        }
      }
    },
  },
  plugins: [],
}