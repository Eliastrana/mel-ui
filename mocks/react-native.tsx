/** react-native-web plus the few things it leaves out. */
import { action } from "storybook/actions";

export * from "react-native-web";
export const ActionSheetIOS = { showActionSheetWithOptions: (options: unknown) => action("action sheet")(options), showShareActionSheetWithOptions: (options: unknown) => action("share sheet")(options) };
export const Alert = { alert: (title: string, message?: string) => action("alert")(title, message), prompt: () => {} };
export const PlatformColor = (name: string) => name;
export const DynamicColorIOS = (c: { light: string }) => c.light;
export const ToastAndroid = { show: () => {}, SHORT: 0, LONG: 1 };
export const PermissionsAndroid = { request: async () => "granted", PERMISSIONS: {}, RESULTS: { GRANTED: "granted" } };
export const requireNativeComponent = () => () => null;
export const TurboModuleRegistry = { get: () => null, getEnforcing: () => ({}) };
