/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Press Start 2P"', 'ui-monospace', 'monospace'],
        body: ['"VT323"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
