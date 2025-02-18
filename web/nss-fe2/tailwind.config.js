/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#3B82F6", // Blue-500
          foreground: "#FFFFFF",
        },
        destructive: {
          DEFAULT: "#EF4444", // Red-500
          foreground: "#FFFFFF",
        },
        muted: {
          DEFAULT: "#6B7280", // Gray-500
          foreground: "#9CA3AF", // Gray-400
        },
      },
    },
  },
  plugins: [],
};
