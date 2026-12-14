/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { Platform } from 'react-native';

const tintColorLight = '#0a7ea4';
const tintColorDark = '#fff';

export const Colors = {
  light: {
    text: '#11181C',
    background: '#fff',
    tint: tintColorLight,
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
  },
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

type PaletteShape = {
  background: string; surface: string; inset: string;
  ink: string; secondary: string; border: string;
  accent: string; accentSoft: string; sand: string;
  onAccent: string; warm: string; deep: string;
  /** Top tint of the frontpage header: by default, clear day, night, grey weather. */
  sky: string; skyDay: string; skyNight: string; skyGrey: string;
};

/** Candidate palettes, all drawn from Meløya: sea, fjord, boathouses, heather and the midnight sun. */
export const PALETTES = {
  // The current look: sea and stone.
  sea: {
    background: '#F5F6F2', surface: '#FFFFFF', inset: '#ECF0EA',
    ink: '#0F2F2D', secondary: '#5E726E', border: '#DDE5DE',
    accent: '#0E6B63', accentSoft: '#D9ECE4', sand: '#EBD9B4',
    onAccent: '#FFFFFF', warm: '#946B36', deep: '#0B2B29',
    sky: '#D8E4EA', skyDay: '#CFE6F2', skyNight: '#C5D0E0', skyGrey: '#C9D6DE',
  },
  // Deep fjord blue with glacier ice.
  fjord: {
    background: '#F3F6F9', surface: '#FFFFFF', inset: '#E8EEF4',
    ink: '#10243A', secondary: '#5A6B7D', border: '#DAE2EA',
    accent: '#1D5F94', accentSoft: '#D6E6F4', sand: '#EBD9B4',
    onAccent: '#FFFFFF', warm: '#9A6B2F', deep: '#0C1F33',
    sky: '#D6E2EC', skyDay: '#CFE0F0', skyNight: '#C3CCE0', skyGrey: '#C8D3DD',
  },
  // Nordland boathouse red on warm paper.
  rorbu: {
    background: '#F7F3EE', surface: '#FFFFFF', inset: '#F0EAE2',
    ink: '#2B1D18', secondary: '#7A6860', border: '#E6DDD3',
    accent: '#B23A2B', accentSoft: '#F4DDD6', sand: '#EBD9B4',
    onAccent: '#FFFFFF', warm: '#946B36', deep: '#2A1612',
    sky: '#EAD9CC', skyDay: '#F0DCCB', skyNight: '#D5CBD3', skyGrey: '#DAD0CB',
  },
  // Heather on the hillsides.
  lyng: {
    background: '#F6F4F7', surface: '#FFFFFF', inset: '#EDE9F0',
    ink: '#25182E', secondary: '#6B5F73', border: '#E3DDE8',
    accent: '#6B3F8C', accentSoft: '#E8DDF1', sand: '#EBD9B4',
    onAccent: '#FFFFFF', warm: '#946B36', deep: '#1F1228',
    sky: '#E2D9EA', skyDay: '#DFD3EA', skyNight: '#CFC8E0', skyGrey: '#D6D0DD',
  },
  // Midnight sun: amber on warm cream, indigo ink.
  sol: {
    background: '#FAF5EA', surface: '#FFFFFF', inset: '#F2EAD8',
    ink: '#1E2540', secondary: '#6A6D80', border: '#E8DEC8',
    accent: '#C9650E', accentSoft: '#FBE3C4', sand: '#EBD9B4',
    onAccent: '#FFFFFF', warm: '#946B36', deep: '#161B33',
    sky: '#F1E2C6', skyDay: '#F9DFB5', skyNight: '#CBC8DC', skyGrey: '#D9D2C8',
  },
} satisfies Record<string, PaletteShape>;

/** Which palette the app uses. */
const CHOSEN: keyof typeof PALETTES = 'sea';

export const Palette: PaletteShape = PALETTES[CHOSEN];
export const Space = { xs: 4, sm: 8, md: 12, lg: 20, xl: 28, xxl: 40 };
export const Radius = { sm: 12, md: 18, lg: 26 };
