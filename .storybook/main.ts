import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.tsx"],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
  framework: "@storybook/react-vite",
  // Relative paths, so the built site also works from a sub-folder such as GitHub Pages.
  viteFinal: (vite) => ({ ...vite, base: "./" }),
};
export default config;
