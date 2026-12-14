/**
 * The one source of truth for mel-UI's look. The Tailwind preset, the CSS variables and the Storybook pages are all
 * read from here (styles.css repeats the light and dark values, checked by the Colors story).
 */

/** The app's sea green, the accent. */
export const sea = {
  50: "#EEF6F2", 100: "#D9ECE4", 200: "#B5D9CD", 300: "#86BFB0", 400: "#4A9C8E",
  500: "#228074", 600: "#0E6B63", 700: "#0C5A54", 800: "#0B4A45", 900: "#0B2B29", 950: "#071C1B",
};

/** Warm, green-tinted greys. */
export const stone = {
  50: "#F5F6F2", 100: "#ECF0EA", 200: "#DDE5DE", 300: "#C5D0CA", 400: "#93A39F",
  500: "#778985", 600: "#5E726E", 700: "#3F5551", 800: "#1F3D3A", 900: "#0F2F2D", 950: "#091E1D",
};

/** What a colour is for. Components only use these, so light and dark come for free. */
export const semantic = {
  bg: { light: "#F5F6F2", dark: "#091E1D", use: "Page background" },
  surface: { light: "#FFFFFF", dark: "#0F2F2D", use: "Cards, pills, inputs" },
  inset: { light: "#ECF0EA", dark: "#153A37", use: "Grouped rows, tracks, wells" },
  line: { light: "#DDE5DE", dark: "#1F3D3A", use: "Hairlines and rings" },
  ink: { light: "#0F2F2D", dark: "#E6EEE9", use: "Text" },
  muted: { light: "#5E726E", dark: "#93A39F", use: "Secondary text" },
  accent: { light: "#0E6B63", dark: "#4A9C8E", use: "Primary actions" },
  "accent-hover": { light: "#0C5A54", dark: "#5AAA9C", use: "Primary actions under the pointer" },
  "on-accent": { light: "#FFFFFF", dark: "#071C1B", use: "Text on accent" },
  soft: { light: "#D9ECE4", dark: "#153A37", use: "Soft buttons, tags" },
  "on-soft": { light: "#0B4A45", dark: "#B5D9CD", use: "Text on soft" },
  danger: { light: "#A5261E", dark: "#F2A29B", use: "Destructive actions, errors" },
  "danger-soft": { light: "#F6D9D5", dark: "#46201E", use: "Error backgrounds" },
  "on-danger": { light: "#FFFFFF", dark: "#2A0D0B", use: "Text on danger" },
  warning: { light: "#855A0E", dark: "#EBCB84", use: "Some queue, caution" },
  "warning-soft": { light: "#F7E9C8", dark: "#3D3015", use: "Caution backgrounds" },
  success: { light: "#1A6A3F", dark: "#94D6B0", use: "No queue, done" },
  "success-soft": { light: "#DDF0E4", dark: "#173D29", use: "Success backgrounds" },
};

/** The other palettes drawn from Meløya that the app keeps ready. */
export const palettes = {
  sea: { background: "#F5F6F2", ink: "#0F2F2D", accent: "#0E6B63", accentSoft: "#D9ECE4", about: "Sea and stone. In use." },
  fjord: { background: "#F3F6F9", ink: "#10243A", accent: "#1D5F94", accentSoft: "#D6E6F4", about: "Deep fjord blue with glacier ice." },
  rorbu: { background: "#F7F3EE", ink: "#2B1D18", accent: "#B23A2B", accentSoft: "#F4DDD6", about: "Nordland boathouse red on warm paper." },
  lyng: { background: "#F6F4F7", ink: "#25182E", accent: "#6B3F8C", accentSoft: "#E8DDF1", about: "Heather on the hillsides." },
  sol: { background: "#FAF5EA", ink: "#1E2540", accent: "#C9650E", accentSoft: "#FBE3C4", about: "Midnight sun on warm cream." },
};

export const fonts = {
  sans: ["system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "Helvetica", "Arial", "sans-serif"],
  display: ["Redaction", "Georgia", "serif"],
};

export const radius = { lg: "12px", xl: "18px", "2xl": "26px" };
export const space = { xs: 4, sm: 8, md: 12, lg: 20, xl: 28, xxl: 40 };
export const shadow = {
  card: "0 4px 12px rgb(11 43 41 / 0.05), 0 1px 2px rgb(11 43 41 / 0.05)",
  float: "0 10px 30px rgb(11 43 41 / 0.14)",
};
