/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        fantasy: ['Cinzel', 'serif'],
        body: ['Inter', 'sans-serif']
      },
      colors: {
        abyss: '#09050f',
        ember: '#f8c256',
        arcane: '#6d4dff'
      }
    }
  },
  plugins: []
}
