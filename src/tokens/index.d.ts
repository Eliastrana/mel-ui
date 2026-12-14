type Scale = Record<50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950, string>;
export declare const sea: Scale;
export declare const stone: Scale;
export declare const semantic: Record<string, { light: string; dark: string; use: string }>;
export declare const palettes: Record<string, { background: string; ink: string; accent: string; accentSoft: string; about: string }>;
export declare const fonts: { sans: string[]; display: string[] };
export declare const radius: Record<"lg" | "xl" | "2xl", string>;
export declare const space: Record<"xs" | "sm" | "md" | "lg" | "xl" | "xxl", number>;
export declare const shadow: Record<"card" | "float", string>;
