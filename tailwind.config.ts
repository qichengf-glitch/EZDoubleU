import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
    "./hooks/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        anton: ["var(--font-anton)", "sans-serif"],
      },
      colors: {
        wc: {
          blue: "#0055A4",
          red: "#E4002B",
          green: "#00843D",
          white: "#FFFFFF",
          navy: "#0A2540",
          bg: "#F4F7FB",
        },
      },
      boxShadow: {
        glow:
          "0 1px 2px rgba(0, 85, 164, 0.06), 0 8px 24px rgba(15, 23, 42, 0.05), 0 0 0 1px rgba(0, 85, 164, 0.05)",
      },
      backgroundImage: {
        grid: "linear-gradient(rgba(0,85,164,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(0,85,164,0.05) 1px, transparent 1px)",
        "wc-stripe":
          "linear-gradient(90deg, #0055A4 0%, #0055A4 33.3%, #E4002B 33.3%, #E4002B 66.6%, #00843D 66.6%, #00843D 100%)",
      },
    },
  },
  plugins: [],
};

export default config;
