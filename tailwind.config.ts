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
        ivory: { 50: "#FFFFFF", 100: "#FAF8F5", 200: "#F4F0E9", 300: "#E9E4DC" },
        burgundy: { 50: "#F0F8F7", 100: "#E7F1F1", 200: "#C9E1DE", 500: "#267A78", 600: "#0F5C5C", 700: "#0B4646", 800: "#1A2424" },
        gold: { 100: "#F6EFE2", 200: "#EBDBBC", 400: "#D9BD89", 500: "#C9A96E", 600: "#96733D" },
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
        soft: "0 4px 20px -2px rgba(15, 92, 92, 0.08), 0 2px 8px -2px rgba(32, 20, 16, 0.04)",
        card: "0 10px 30px -5px rgba(26, 36, 36, 0.10)"
      }
    }
  },
  plugins: []
};

export default config;
