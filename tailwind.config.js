/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        cockpit: {
          bg0: "#04060f",
          bg1: "#050818",
        },
        cyan: { 400: "#22d3ee", 500: "#06b6d4" },
        amber: { 400: "#fbbf24" },
      },
      fontFamily: {
        thin: ["System"],
      },
    },
  },
  plugins: [],
};
