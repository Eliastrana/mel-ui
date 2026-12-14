import type { Preview } from "@storybook/react-vite";
import { useEffect } from "react";
import "../src/styles.css";
import "./preview.css";

const preview: Preview = {
  tags: ["autodocs"],
  globalTypes: {
    theme: {
      description: "Light or dark",
      toolbar: { title: "Theme", icon: "contrast", items: [{ value: "light", title: "Light" }, { value: "dark", title: "Dark" }], dynamicTitle: true },
    },
  },
  initialGlobals: { theme: "light" },
  parameters: {
    layout: "padded",
    controls: { matchers: { color: /(background|color)$/i } },
    options: { storySort: { order: ["Introduction", "Foundations", "Actions", "Forms", "Layout", "Display", "Feedback", "Navigation", "Meløya"] } },
  },
  decorators: [
    (Story, context) => {
      const dark = context.globals.theme === "dark";
      useEffect(() => {
        document.documentElement.classList.toggle("dark", dark);
      }, [dark]);
      return (
        <div className="bg-mel-bg p-2 font-sans text-mel-ink antialiased">
          <Story />
        </div>
      );
    },
  ],
};
export default preview;
