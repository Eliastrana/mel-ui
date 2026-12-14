import React, { useEffect } from "react";
import { Pressable } from "react-native";
import { action } from "storybook/actions";

const go = (name: string) => (to?: unknown) => action(name)(to);
export const router = { push: go("push"), replace: go("replace"), navigate: go("navigate"), back: go("back"), dismiss: go("dismiss"), dismissAll: go("dismissAll"), dismissTo: go("dismissTo"), setParams: go("setParams"), canGoBack: () => true, canDismiss: () => true };
export const useRouter = () => router;
export const useLocalSearchParams = () => ({ slug: "sak-0", id: "a0", date: "2026-12-20" });
export const useGlobalSearchParams = useLocalSearchParams;
export const useSegments = () => ["(tabs)"];
export const usePathname = () => "/";
export const useNavigation = () => ({ setOptions() {}, goBack: go("back"), navigate: go("navigate"), addListener: () => () => {} });
export function useFocusEffect(effect: () => void | (() => void)) {
  useEffect(() => effect(), [effect]);
}
export function Link({ href, asChild, children, onPress, ...rest }: any) {
  const press = (e: unknown) => { onPress?.(e); router.push(href); };
  if (asChild && React.isValidElement<any>(children)) return React.cloneElement(children, { onPress: press });
  return <Pressable {...rest} onPress={press}>{children}</Pressable>;
}
export const Stack = Object.assign(({ children }: any) => <>{children}</>, { Screen: () => null });
export const Tabs = Stack;
export const Redirect = () => null;
export type Href = string;
