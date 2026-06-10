import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        treasury: {
          navy: "#1e3a5f",
          gold: "#c9a227",
          slate: "#f4f6f8",
        },
      },
    },
  },
  plugins: [],
};

export default config;
