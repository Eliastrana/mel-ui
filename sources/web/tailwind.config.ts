// tailwind.config.js
import type { Config } from "tailwindcss";

/** App palette: background #F5F6F2, inset #ECF0EA, border #DDE5DE, secondary #5E726E, ink #0F2F2D, deep #0B2B29. */
function stone() {
  return {
    50: "#F5F6F2",
    100: "#ECF0EA",
    200: "#DDE5DE",
    300: "#C5D0CA",
    400: "#93A39F",
    500: "#778985",
    600: "#5E726E",
    700: "#3F5551",
    800: "#1F3D3A",
    900: "#0F2F2D",
    950: "#091E1D",
  };
}

/** App accent #0E6B63 with its soft tint #D9ECE4. */
function sea() {
  return {
    50: "#EEF6F2",
    100: "#D9ECE4",
    200: "#B5D9CD",
    300: "#86BFB0",
    400: "#4A9C8E",
    500: "#228074",
    600: "#0E6B63",
    700: "#0C5A54",
    800: "#0B4A45",
    900: "#0B2B29",
    950: "#071C1B",
  };
}

export default {
  darkMode: "class", // Enable class-based dark mode

  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // The same look as the Meløya app: sea-green accent, warm stone neutrals, Redaction for display text.
      fontFamily: {
        sans: [
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
        display: ["Redaction", "Georgia", "serif"],
      },
      borderRadius: {
        lg: "12px",
        xl: "18px",
        "2xl": "26px",
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        surface: "var(--surface)",
        accent: "var(--accent)",
        // Greys lean towards the app's green-tinted ink and stone.
        neutral: stone(),
        gray: stone(),
        slate: stone(),
        zinc: stone(),
        stone: stone(),
        // Every blue the site used is now the app's sea green.
        blue: sea(),
        sky: sea(),
        cyan: sea(),
        indigo: sea(),
      },
      keyframes: {
        // Existing Keyframes
        fadeOut: {
          "0%": { opacity: "1", transform: "scale(1)" },
          "62.5%": { opacity: "1", transform: "scale(1)" }, // Wait for 5s (5s / 8s total duration)
          "100%": { opacity: "0", transform: "scale(1.2)" },
        },
        slideUp: {
          "0%": { transform: "translateY(100%)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        // New Keyframes for Dark Mode Toggle Animations
        spinSun: {
          from: { transform: "rotate(0deg)" },
          to: { transform: "rotate(360deg)" },
        },
        spinMoon: {
          from: { transform: "rotate(360deg)" },
          to: { transform: "rotate(0deg)" },
        },
      },
      animation: {
        // Existing Animations
        fadeOut: "fadeOut 4s forwards", // Total duration is 8s (5s delay + 3s animation)
        slideUp: "slideUp 0.5s ease-out forwards", // Animation for sliding up
        // New Animations for Dark Mode Toggle
        spinSun: "spinSun 0.6s forwards",
        spinMoon: "spinMoon 0.6s forwards",
      },
    },
  },
  plugins: [],
} satisfies Config;
