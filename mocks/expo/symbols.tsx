import React from "react";

export function SymbolView({ fallback }: any) {
  return fallback ?? null;
}
export type SymbolViewProps = { name: string };
export type SymbolWeight = string;
