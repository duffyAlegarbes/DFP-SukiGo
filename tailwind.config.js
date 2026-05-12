/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        islandTeal: "#008B8B",
        goldenMango: "#FFB000",
        sukiDark: "#2D3748",
        sukiLight: "#F7FAFC",
      },
      fontFamily: {
        // Change these names to be more distinct
        'suki-reg': ['Inter_400Regular'], 
        'suki-bold': ['Inter_700Bold'],
      }
    },
  },
  plugins: [],
}