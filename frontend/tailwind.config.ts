import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: "#0d5db8",
        "brand-deep": "#0b4a8f",
        accent: "#1c8f7a",
      },
      fontFamily: {
        sans: ["Space Grotesk", "Manrope", "Avenir Next", "Segoe UI", "sans-serif"],
        display: ["Space Grotesk", "Manrope", "Avenir Next", "Segoe UI", "sans-serif"],
      },
    },
  },
};

export default config;
