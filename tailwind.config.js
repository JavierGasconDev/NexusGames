/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/renderer/index.html',
    './src/renderer/src/**/*.{js,ts,jsx,tsx}'
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        gaming: {
          950: '#0a0a0f',
          900: '#12121a',
          800: '#1c1c28',
          700: '#2a2a3c',
          accent: '#6366f1',
          accentHover: '#4f46e5'
        }
      }
    }
  },
  plugins: []
}

