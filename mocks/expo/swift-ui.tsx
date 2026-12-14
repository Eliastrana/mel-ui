/** SwiftUI views only exist on iOS. These are web stand-ins with the same props. */
import React from "react";

export const Host = ({ children, style }: any) => <div style={{ display: "flex", ...flat(style) }}>{children}</div>;
export const HStack = ({ children }: any) => <div style={{ display: "flex", gap: 8, alignItems: "center" }}>{children}</div>;
const flat = (s: any) => Object.assign({}, ...[s].flat(3).filter(Boolean));
export const Button = ({ children, onPress }: any) => <button type="button" onClick={onPress} style={{ borderRadius: 999, padding: "10px 16px", background: "#D9ECE4", color: "#0E6B63", fontWeight: 600, width: "100%" }}>{children}</button>;
export const Picker = ({ options = [], selectedIndex, onOptionSelected, color }: any) => (
  <select value={selectedIndex ?? 0} onChange={(e) => onOptionSelected?.({ nativeEvent: { index: Number(e.target.value) } })} style={{ width: "100%", border: 0, background: "transparent", color, font: "16px system-ui" }}>
    {options.map((o: string, i: number) => <option key={o} value={i}>{o}</option>)}
  </select>
);
export const TextField = ({ defaultValue, placeholder, onChangeText }: any) => <input defaultValue={defaultValue} placeholder={placeholder} onChange={(e) => onChangeText?.(e.target.value)} style={{ width: "100%", border: 0, background: "transparent", font: "16px system-ui" }} />;
