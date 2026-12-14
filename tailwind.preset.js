import { fonts, radius, sea, semantic, shadow, stone } from "./src/tokens/index.js";

const mel = Object.fromEntries(Object.keys(semantic).map((name) => [name, `rgb(var(--mel-${name}) / <alpha-value>)`]));

/** Add to `presets` in tailwind.config, and add "./node_modules/melui/src/**\/*.{ts,tsx}" to `content`. */
export default {
  darkMode: "class",
  theme: {
    extend: {
      colors: { mel, sea, stone },
      fontFamily: fonts,
      borderRadius: radius,
      boxShadow: shadow,
    },
  },
};
