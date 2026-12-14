import React, { forwardRef, useImperativeHandle } from "react";
import { ScrollView, View } from "react-native";

const Sheet = forwardRef(function Sheet({ children, backgroundStyle }: any, ref) {
  useImperativeHandle(ref, () => ({ expand() {}, close() {}, snapToIndex() {}, present() {}, dismiss() {} }));
  return <View style={[{ backgroundColor: "#fff", borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 12 }, backgroundStyle]}>{children}</View>;
});
export default Sheet;
export const BottomSheetModal = Sheet;
export const BottomSheetModalProvider = ({ children }: any) => <>{children}</>;
export const BottomSheetView = View;
export const BottomSheetScrollView = ScrollView;
export const BottomSheetBackdrop = () => null;
