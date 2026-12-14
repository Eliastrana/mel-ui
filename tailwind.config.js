import preset from "./tailwind.preset.js";
import web from "./sources/web/tailwind.config.ts";

// The website's settings first, so its components look as they do on meloya.no, with the mel-UI colours added.
export default {
  ...web,
  presets: [preset],
  content: ["./src/**/*.{ts,tsx}", "./.storybook/**/*.{ts,tsx}", "./sources/web/**/*.{ts,tsx}", "./stories/**/*.{ts,tsx}"],
};
