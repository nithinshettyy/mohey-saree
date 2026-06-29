/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#7B1C2E', // Deep maroon
          light: '#9e2d42',
          dark: '#59121f',
        },
        accent: {
          DEFAULT: '#C9A84C', // Gold
          light: '#d9bf73',
          dark: '#a8862f',
        },
        cream: {
          DEFAULT: '#FAF8F5', // Creamy white
          dark: '#F0EAE1',
        }
      },
      fontFamily: {
        heading: ['"Playfair Display"', 'serif'],
        body: ['"Poppins"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
