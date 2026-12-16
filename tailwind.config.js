/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./src/**/*.{js,ts,jsx,tsx}",
    "./app/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Geist", "Inter", "system-ui", "sans-serif"],
      },
      colors: {
        primary: "#1D4ED8",
        "primary-hover": "#1E40AF",
        background: "#F8FAFC",
        surface: "#FFFFFF",
        "primary-text": "#0F172A",
        "secondary-text": "#64748B",
        border: "#E2E8F0",
        success: "#166534",
        error: "#DC2626",
      },
      borderRadius: {
        lg: ".5rem",
      },
      spacing: {
        14: "3.5rem",
        18: "4.5rem",
      },
    },
  },
  plugins: [],
}