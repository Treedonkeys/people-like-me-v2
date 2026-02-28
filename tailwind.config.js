/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: '#F1EEE3',
        'cream-dark': '#E8E5DB',
      },
      fontFamily: {
        mono: ['Courier Prime', 'monospace'],
      },
    },
  },
  plugins: [],
}