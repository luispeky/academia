import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // Paleta de destaque do sistema: tom vinho/bordô.
        brand: {
          50: "#fbf3f5",
          100: "#f7e5ea",
          200: "#eec4ce",
          300: "#df95a8",
          400: "#cb5d77",
          500: "#b03a55",
          600: "#922741",
          700: "#7a1f36",
          800: "#641b2e",
          900: "#4f1726",
        },
        wine: {
          50: "#fbf3f5",
          100: "#f7e5ea",
          200: "#eec4ce",
          300: "#df95a8",
          400: "#cb5d77",
          500: "#b03a55",
          600: "#922741",
          700: "#7a1f36",
          800: "#641b2e",
          900: "#4f1726",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
