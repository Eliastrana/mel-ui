import type { Preview } from "@storybook/react-native-web-vite";
import { useEffect, type ReactNode } from "react";
import "../mocks/fetch";
import "../mocks/google-globals";
import "material-symbols/outlined.css";
import "../sources/web/app/globals.css";
import "../src/tokens.css";
import "./preview.css";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { setSignedIn } from "../mocks/firebase/auth";
import { AuthProvider as WebAuth } from "../sources/web/components/auth/AuthProvider";
import { AuthProvider as AppAuth } from "../sources/app/components/auth/AuthProvider";

/** The real components expect their own project's providers around them. */
function Frame({ platform, bare, children }: { platform?: "web" | "app"; bare?: boolean; children: ReactNode }) {
  if (bare) return <div className="min-h-screen bg-mel-bg font-sans text-mel-ink antialiased">{children}</div>;
  if (platform === "web") return <WebAuth><div className="font-sans text-mel-ink antialiased">{children}</div></WebAuth>;
  if (platform === "app") {
    return (
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 393, height: 852 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      <AppAuth>
        <div style={{ width: "100%", maxWidth: 393, boxSizing: "border-box", margin: "0 auto", display: "flex", flexDirection: "column", gap: 12, background: "#F5F6F2", color: "#0F2F2D", padding: 16, borderRadius: 24, fontFamily: "system-ui" }}>{children}</div>
      </AppAuth>
      </SafeAreaProvider>
    );
  }
  return <div className="bg-mel-bg p-2 font-sans text-mel-ink antialiased">{children}</div>;
}

const preview: Preview = {
  tags: ["autodocs"],
  globalTypes: {
    theme: { description: "Light or dark (website and mel-UI)", toolbar: { title: "Theme", icon: "contrast", items: [{ value: "light", title: "Light" }, { value: "dark", title: "Dark" }], dynamicTitle: true } },
    signedIn: { description: "Signed in or not", toolbar: { title: "User", icon: "user", items: [{ value: "yes", title: "Signed in" }, { value: "no", title: "Signed out" }], dynamicTitle: true } },
  },
  initialGlobals: { theme: "light", signedIn: "yes" },
  parameters: {
    layout: "padded",
    options: { storySort: { order: ["Introduction", "Design system", ["Foundations", "Actions", "Forms", "Layout", "Display", "Feedback", "Navigation", "Meløya"], "App", "Website"] } },
  },
  decorators: [
    (Story, context) => {
      const dark = context.globals.theme === "dark";
      const signedIn = context.globals.signedIn !== "no";
      setSignedIn(signedIn);
      useEffect(() => {
        document.documentElement.classList.toggle("dark", dark);
      }, [dark]);
      return (
        <Frame platform={context.parameters.platform} bare={context.parameters.layout === "fullscreen" && context.title === "Introduction"}>
          <Story />
        </Frame>
      );
    },
  ],
};
export default preview;
