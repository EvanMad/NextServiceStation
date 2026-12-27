/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  // Or hover styles stick after a tap on phones.
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      // Values live in index.css so day and night can swap them.
      colors: {
        verge: "var(--verge)",
        ink: "var(--ink)",
        soft: "var(--ink-soft)",
        faint: "var(--ink-faint)",
        amber: "var(--amber)",
        "on-amber": "var(--on-amber)",
        sign: "var(--sign)",
      },
      fontFamily: {
        sans: ['"National Park Variable"', "system-ui", "sans-serif"],
      },
      // Wide enough for the road to run down the middle of the page.
      screens: { wide: "900px" },
    },
  },
  plugins: [],
};
