import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        challenger: "#dc2626",
        ally: "#059669",
        stranger: "#6b7280",
        strategist: "#7c3aed",
        realist: "#ea580c",
        moderator: "#0f172a",
      },
    },
  },
  plugins: [],
};

export default config;
