/** Phone-only features (haptics, notifications, camera, location, files, sign in). They answer politely and do nothing. */
const granted = { status: "granted", granted: true, canAskAgain: true };
const ok = async () => granted;
const nothing = async () => undefined;

export const impactAsync = nothing, selectionAsync = nothing, notificationAsync = nothing;
export const ImpactFeedbackStyle = { Light: "light", Medium: "medium", Heavy: "heavy", Soft: "soft", Rigid: "rigid" };
export const NotificationFeedbackType = { Success: "success", Warning: "warning", Error: "error" };

export const getPermissionsAsync = ok, requestPermissionsAsync = ok, requestForegroundPermissionsAsync = ok, getForegroundPermissionsAsync = ok, requestBackgroundPermissionsAsync = ok, requestMediaLibraryPermissionsAsync = ok, requestCameraPermissionsAsync = ok;
export const useForegroundPermissions = () => [granted, ok, ok] as const;
export const getCurrentPositionAsync = async () => ({ coords: { latitude: 66.86, longitude: 13.7, heading: 0, accuracy: 10 } });
export const getLastKnownPositionAsync = getCurrentPositionAsync;
export const watchPositionAsync = async () => ({ remove() {} });
export const watchHeadingAsync = watchPositionAsync;
export const Accuracy = { Low: 2, Balanced: 3, High: 4 };
export const reverseGeocodeAsync = async () => [];

export const setNotificationHandler = () => {}, setNotificationChannelAsync = nothing, scheduleNotificationAsync = nothing, cancelScheduledNotificationAsync = nothing, getAllScheduledNotificationsAsync = async () => [];
export const getExpoPushTokenAsync = async () => ({ data: "demo" }), getDevicePushTokenAsync = async () => ({ data: "demo" });
export const addNotificationResponseReceivedListener = () => ({ remove() {} }), addNotificationReceivedListener = () => ({ remove() {} }), addPushTokenListener = () => ({ remove() {} });
export const AndroidImportance = { DEFAULT: 3, HIGH: 4 };

export const launchImageLibraryAsync = async () => ({ canceled: true, assets: [] }), launchCameraAsync = launchImageLibraryAsync;
export const MediaTypeOptions = { Images: "images" };
export const manipulateAsync = async (uri: string) => ({ uri, width: 800, height: 500 });
export const SaveFormat = { JPEG: "jpeg", PNG: "png" };

export const openBrowserAsync = async (url: string) => (console.info("Would open", url), { type: "dismiss" });
export const openAuthSessionAsync = openBrowserAsync, maybeCompleteAuthSession = () => ({ type: "success" }), dismissBrowser = () => {};
export const WebBrowserPresentationStyle = { AUTOMATIC: "automatic", PAGE_SHEET: "pageSheet" };

export const useAuthRequest = () => [null, null, async () => ({ type: "dismiss" })] as const;
export const isAvailableAsync = async () => false, signInAsync = nothing;
export const AppleAuthenticationScope = { FULL_NAME: 0, EMAIL: 1 };
export const AppleAuthenticationButton = () => null;
export const AppleAuthenticationButtonType = { SIGN_IN: 0 }, AppleAuthenticationButtonStyle = { BLACK: 0 };

export const preventAutoHideAsync = nothing, hideAsync = nothing, setOptions = () => {};
export const randomUUID = () => crypto.randomUUID();
export const digestStringAsync = async () => "demo";
export const CryptoDigestAlgorithm = { SHA256: "SHA-256" };
export const getItemAsync = async () => null, setItemAsync = nothing, deleteItemAsync = nothing;
export const shareAsync = nothing, printAsync = nothing, printToFileAsync = async () => ({ uri: "" });
export const createAudioPlayer = () => ({ play() {}, pause() {}, remove() {}, seekTo: nothing, addListener: () => ({ remove() {} }), currentTime: 0, duration: 120, playing: false, isLoaded: true });
export const setAudioModeAsync = nothing;
export class Asset {
  static fromModule(m: unknown) { return { uri: String(m), localUri: String(m), downloadAsync: nothing }; }
}
export class File { uri = ""; exists = false; constructor(..._: unknown[]) {} write() {} delete() {} create() {} text() { return ""; } copy() {} async base64() { return ""; } }
export class Directory { uri = ""; exists = false; constructor(..._: unknown[]) {} create() {} delete() {} list() { return []; } }
export const Paths = { document: "", cache: "" };
export class NativeModule {}
export const requireOptionalNativeModule = () => ({});
export const requireNativeModule = requireOptionalNativeModule;
export const requireNativeViewManager = () => () => null;
export default {};
export const GoogleSignin = { configure() {}, hasPlayServices: async () => true, signIn: async () => ({ type: "cancelled" }), signOut: async () => {} };
export const isSuccessResponse = () => false;
