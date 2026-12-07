import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        background: "var(--background)",
        foreground: "var(--foreground)",
        primary: {
          DEFAULT: "var(--primary)",
          foreground: "var(--primary-foreground)",
        },
        secondary: {
          DEFAULT: "var(--secondary)",
          foreground: "var(--secondary-foreground)",
        },
        destructive: {
          DEFAULT: "var(--destructive)",
          foreground: "var(--destructive-foreground, #ffffff)",
        },
        muted: {
          DEFAULT: "var(--muted)",
          foreground: "var(--muted-foreground)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          foreground: "var(--accent-foreground)",
        },
        popover: {
          DEFAULT: "var(--popover)",
          foreground: "var(--popover-foreground)",
        },
        card: {
          DEFAULT: "var(--card)",
          foreground: "var(--card-foreground)",
        },
        sidebar: {
          DEFAULT: "var(--sidebar)",
          foreground: "var(--sidebar-foreground)",
          primary: "var(--sidebar-primary)",
          "primary-foreground": "var(--sidebar-primary-foreground)",
          accent: "var(--sidebar-accent)",
          "accent-foreground": "var(--sidebar-accent-foreground)",
          border: "var(--sidebar-border)",
          ring: "var(--sidebar-ring)",
        },
        bg: "var(--bg)",
        "bg-raised": "var(--bg-raised)",
        panel: "var(--panel)",
        "panel-2": "var(--panel-2)",
        hairline: "var(--hairline)",
        silver: "var(--silver)",
        "silver-dim": "var(--silver-dim)",
        "accent-blue": "var(--accent-blue)",
        "accent-blue-strong": "var(--accent-blue-strong)",
        text: "var(--text)",
        "text-dim": "var(--text-dim)",
        black2: "var(--black)",
        danger: "#d9645a",
      },
      fontFamily: {
        display: ["'Big Shoulders Display'", "sans-serif"],
        sans: ["Inter", "sans-serif"],
        body: ["'Manrope'", "sans-serif"],       
        mono: ["'IBM Plex Mono'", "monospace"],   
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        img: "10px",
      },
      boxShadow: {
        glass: "0 8px 40px rgba(0,0,0,0.55)",     
      },
      backdropBlur: {
        xs: "2px",                                 
      },
      keyframes: {
        fadeInQ: {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        fadeInQ: "fadeInQ 0.35s ease",
      },
    },
  },
  plugins: [],
};
export default config;