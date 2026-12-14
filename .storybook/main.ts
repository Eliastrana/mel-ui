import type { StorybookConfig } from "@storybook/react-native-web-vite";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const mock = (file: string) => path.join(root, "mocks", file);

/** Package → stand-in. Everything that needs a server or a phone ends up here. */
const stubs: Record<string, string> = {
  "@vis.gl/react-google-maps": "google-maps.tsx",
  "next/link": "next/link.tsx", "next/image": "next/image.tsx", "next/navigation": "next/navigation.ts", "next/dynamic": "next/dynamic.tsx", "next/script": "next/script.tsx", "next/head": "next/script.tsx",
  "firebase/app": "firebase/app.ts", "firebase/auth": "firebase/auth.ts", "firebase/firestore": "firebase/firestore.ts", "firebase/functions": "firebase/functions.ts", "firebase/storage": "firebase/storage.ts",
  "@sanity/client": "sanity-client.ts", "@sanity/image-url": "sanity-image-url.ts",
  "expo-router": "expo/router.tsx", "expo-image": "expo/image.tsx", "expo-linear-gradient": "expo/linear-gradient.tsx", "expo-blur": "expo/blur.tsx", "expo-symbols": "expo/symbols.tsx", "expo-status-bar": "expo/status-bar.tsx",
  "@expo/vector-icons/MaterialIcons": "expo/material-icons.tsx", "@expo/ui/swift-ui": "expo/swift-ui.tsx", "@expo/ui/swift-ui/modifiers": "expo/swift-ui-modifiers.ts",
  "@react-native-community/datetimepicker": "expo/datetimepicker.tsx", "react-native-maps": "expo/maps.tsx", "react-native-webview": "expo/webview.tsx", "@react-native-async-storage/async-storage": "expo/async-storage.ts",
  "@react-navigation/elements": "expo/bottom-tabs.tsx", "@react-navigation/bottom-tabs": "expo/bottom-tabs.tsx", "@portabletext/react-native": "expo/portabletext-native.tsx", "@gorhom/bottom-sheet": "expo/sheet.tsx",
  ...Object.fromEntries(["expo", "expo-haptics", "expo-location", "expo-notifications", "expo-image-picker", "expo-image-manipulator", "expo-web-browser", "expo-auth-session/providers/google", "expo-apple-authentication", "expo-splash-screen", "expo-crypto", "expo-secure-store", "expo-sharing", "expo-print", "expo-audio", "expo-asset", "expo-file-system", "expo-font", "expo-task-manager", "expo-camera", "expo-system-ui", "expo-modules-core", "@react-native-google-signin/google-signin"].map((n) => [n, "expo/device.ts"])),
};

const exts = ["", ".web.tsx", ".web.ts", ".tsx", ".ts", ".ios.tsx", ".ios.ts", "/index.tsx", "/index.ts"];
const locate = (base: string) => exts.map((e) => base + e).find((p) => fs.existsSync(p) && fs.statSync(p).isFile());

/** Both projects use "@/…" for their own root, so it is resolved by who is asking. */
const sources = {
  name: "melui-sources",
  enforce: "pre" as const,
  transform(code: string, id: string) {
    if (!id.includes("/sources/")) return;
    // The app only lets an example pick a ferry queue level while developing; here it always may.
    const source = id.includes("/app/lib/ferryQueue") ? code.replace("__DEV__ && preview", "preview") : code;
    // The framework turns "react-native" into the web version before plugins see it, so the copied files are pointed
    // at our wrapper while they are read.
    return { code: source.replace(/(from\s+)(["'])react-native\2/g, "$1$2virtual-react-native$2"), map: null };
  },
  resolveId(id: string, importer?: string) {
    if (id === "virtual-react-native") return mock("react-native.tsx");
    if (stubs[id]) return mock(stubs[id]);
    // Left out of the copy on purpose: the Firebase project file and photographs.
    if (id.endsWith("google-services.json")) return mock("google-services.json");
    if (/\.(jpe?g|heic)$/i.test(id)) return mock("photo.svg");
    const side = /^@(web|app)\//.exec(id)?.[1] ?? (id.startsWith("@/") ? /\/sources\/(web|app)\//.exec(importer ?? "")?.[1] : undefined);
    if (side) return locate(path.join(root, "sources", side, id.replace(/^@(web|app)?\//, "")));
  },
};

/**
 * The web plugin turns development mode on for the dev server, also for libraries bundled there without the worklet
 * transform, and the animation library stops on that. This runs after it and keeps the mode off, as in the built site.
 */
const noDevMode = {
  name: "melui-no-dev-mode",
  enforce: "post" as const,
  config: () => ({ define: { __DEV__: "false" }, optimizeDeps: { rolldownOptions: { transform: { define: { __DEV__: "false" } } } } }),
};

const env = {
  NODE_ENV: "development",
  NEXT_PUBLIC_SANITY_PROJECT_ID: "demo", NEXT_PUBLIC_SANITY_DATASET: "demo",
  EXPO_PUBLIC_SANITY_PROJECT_ID: "demo", EXPO_PUBLIC_SANITY_DATASET: "demo", EXPO_OS: "web",
};

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.tsx", "../stories/**/*.stories.tsx"],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
  staticDirs: ["../mocks/public"],
  framework: {
    name: "@storybook/react-native-web-vite",
    options: { pluginReactOptions: { babel: { plugins: [["react-native-worklets/plugin", { disableInlineStylesWarning: true }]] } } },
  },
  viteFinal: (vite) => ({
    ...vite,
    base: "./",
    plugins: [sources, ...(vite.plugins ?? []), noDevMode],
    define: { ...vite.define, "process.env": JSON.stringify(env), __DEV__: "false" },
    optimizeDeps: {
      ...vite.optimizeDeps,
      exclude: [...(vite.optimizeDeps?.exclude ?? []), ...Object.keys(stubs)],
    },
  }),
};
export default config;
