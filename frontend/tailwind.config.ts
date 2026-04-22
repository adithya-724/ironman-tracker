import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: "#0a0e1a",
          2: "#0f1524",
          3: "#161d33",
        },
        line: "#1f2942",
        text: {
          DEFAULT: "#e6eaf5",
          dim: "#8891ab",
          mute: "#5a6380",
        },
        cyan: {
          DEFAULT: "#00d4ff",
          dim: "#0096b8",
        },
        amber: "#ffb020",
        coral: "#ff6b5a",
        success: "#3cd88a",
        danger: "#ff4d6d",
      },
      fontFamily: {
        heading: ["'Space Grotesk'", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
        body: ["'Inter'", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};

export default config;
