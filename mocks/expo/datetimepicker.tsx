import React from "react";

export default function DateTimePicker({ value, mode = "date", onChange }: any) {
  const d = value ?? new Date();
  const text = mode === "time" ? d.toTimeString().slice(0, 5) : d.toISOString().slice(0, 10);
  return (
    <input type={mode === "time" ? "time" : "date"} defaultValue={text} onChange={(e) => onChange?.({ type: "set" }, mode === "time" ? new Date(`${d.toISOString().slice(0, 10)}T${e.target.value}`) : new Date(e.target.value))} style={{ font: "16px system-ui", padding: 8, borderRadius: 10, border: "1px solid #DDE5DE" }} />
  );
}
export const DateTimePickerAndroid = { open: () => {}, dismiss: () => {} };
