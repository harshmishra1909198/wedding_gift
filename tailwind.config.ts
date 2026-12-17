import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        ivory: {
          50: "#FFFAFC",
          100: "#FFF2F7",
          200: "#FCE3EE",
          300: "#F2C5D8"
        },
        burgundy: {
          50: "#FFF0F6",
          100: "#FCE0EC",
          200: "#F7BBD3",
          500: "#D43E7E",
          600: "#B82767",
          700: "#9B2057",
          800: "#701C42"
        },
        gold: {
          100: "#FFF0E8",
          200: "#F4D5C4",
          400: "#D9AB91",
          500: "#C39478",
          600: "#895D48"
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))"
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))"
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))"
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))"
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))"
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))"
        }
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"]
      },
      boxShadow: {
        soft: "0 4px 20px -2px rgba(122, 28, 51, 0.06), 0 2px 8px -2px rgba(32, 20, 16, 0.04)",
        card: "0 10px 30px -5px rgba(58, 24, 30, 0.07)"
      }
    }
  },
  plugins: []
};

export default config;
