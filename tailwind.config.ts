import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        mininter: {
          950: "#061225",
          900: "#0b1e3a",
          800: "#11315c",
          700: "#16457f",
          600: "#1d5fa8"
        }
      }
    }
  },
  plugins: [require("@tailwindcss/forms")]
};

export default config;
