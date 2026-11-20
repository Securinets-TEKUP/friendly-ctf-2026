import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#10202F",
        "ink-2": "#1B3346",
        paper: "#F5F6F4",
        "paper-2": "#ECEEEB",
        gold: "#E3A857",
        "gold-dim": "#C98D3F",
        line: "#D8DCD6",
        teal: "#3E7C74",
        danger: "#C1553D",
      },
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
        mono: ["var(--font-mono)"],
      },
      borderRadius: {
        card: "10px",
      },
    },
  },
  plugins: [],
};

export default config;
