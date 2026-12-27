import { Appearance, Platform } from 'react-native';

import { getItemSync } from '@/lib/device-store';

// Foundly design tokens – same values as the "Foundly Colors" variables in Figma and the landing page.
// On the web every colour is a CSS variable (`var(--fx-…)`), so light/dark mode and the accent colour
// change instantly without re-rendering; the values live in LIGHT / DARK / ACCENTS below and are written
// to the page by lib/appearance.ts. On phones the chosen mode and accent are read once at launch
// (synchronously, before any style is made) and the app reloads when they change.

const LIGHT = {
  lost: '#B04A3F',
  lostHover: '#9C3F35',
  lostBg: '#FBEEEC',
  found: '#2F6F4D',
  foundBg: '#EAF5EE',
  bg: '#F7F7F5',
  card: '#FFFFFF',
  border: '#E8E8E4', // secondary buttons
  borderHover: '#DEDED9',
  text: '#2B2F36',
  textSoft: '#545A65',
  muted: '#686E7A', // 4.9:1 on bg: labels and meta only; text people read uses `text` (7:1+)
  hover: '#F1F1EE',
  surfaceHover: '#FAFAF8',
  track: '#ECECE8', // segmented controls, switches
  sunken: '#EFEFEB', // photo wells, notes
  wash: 'rgba(255,255,255,0.55)', // hover on a track
  bar: 'rgba(255,255,255,0.94)', // phone tab bar
  glass: 'rgba(247,247,245,0.94)', // top nav over the page
  glassCard: 'rgba(255,255,255,0.85)', // chat header and composer
  disabled: '#A9BDBA',
  gTealTop: '#E7F1EE', gTealBottom: '#F4EFE6', gTealLow: '#C9E2DB', gTealHigh: '#F3E7D2',
  gLostTop: '#F9ECE8', gLostBottom: '#F6EFE7', gLostLow: '#F1D3CC', gLostHigh: '#F5E9D6',
  gFoundTop: '#E6F2EA', gFoundBottom: '#F2F0E6', gFoundLow: '#CBE6D4', gFoundHigh: '#F1EAD5',
};

const DARK: typeof LIGHT = {
  lost: '#E8907F',
  lostHover: '#F0A495',
  lostBg: '#3A2523',
  found: '#73C99A',
  foundBg: '#1D3227',
  bg: '#131518',
  card: '#1C1F24',
  border: '#2C3037',
  borderHover: '#363B43',
  text: '#E9EBEE',
  textSoft: '#BCC2CA',
  muted: '#9BA2AD',
  hover: '#262A30',
  surfaceHover: '#21252A',
  track: '#262A30',
  sunken: '#22262B',
  wash: 'rgba(255,255,255,0.06)',
  bar: 'rgba(28,31,36,0.94)',
  glass: 'rgba(19,21,24,0.9)',
  glassCard: 'rgba(28,31,36,0.9)',
  disabled: '#3B4746',
  gTealTop: '#18302C', gTealBottom: '#1E1D1A', gTealLow: '#1F4640', gTealHigh: '#2E2818',
  gLostTop: '#2E1F1E', gLostBottom: '#17191D', gLostLow: 'rgba(232,144,127,0.26)', gLostHigh: 'rgba(232,144,127,0.10)',
  gFoundTop: '#1A2B22', gFoundBottom: '#17191D', gFoundLow: 'rgba(115,201,154,0.26)', gFoundHigh: 'rgba(115,201,154,0.10)',
};

type AccentSet = { primary: string; primaryHover: string; primaryLight: string; primaryTint: string; bubbleMine: string; onPrimary: string; rgb: string };

/** Accent colours people can pick in Settings → Pamja: all soft and muted like Foundly's own teal, so none shouts. */
export const ACCENTS: Record<string, { label: string; light: AccentSet; dark: AccentSet }> = {
  teal: {
    label: 'Gjelbër deti',
    light: { primary: '#28706A', primaryHover: '#215F5A', primaryLight: '#EDF5F3', primaryTint: '#E3F0ED', bubbleMine: '#DCF2EA', onPrimary: '#FFFFFF', rgb: '40,112,106' },
    dark: { primary: '#5FBFB2', primaryHover: '#78CDC1', primaryLight: '#1B2E2C', primaryTint: '#21403C', bubbleMine: '#1E3B36', onPrimary: '#0D1F1D', rgb: '95,191,178' },
  },
  blue: {
    label: 'Blu',
    light: { primary: '#3B6390', primaryHover: '#32557C', primaryLight: '#EEF2F7', primaryTint: '#E3EAF2', bubbleMine: '#DFE7F1', onPrimary: '#FFFFFF', rgb: '59,99,144' },
    dark: { primary: '#8FAAD0', primaryHover: '#A2B9DA', primaryLight: '#1C2430', primaryTint: '#243043', bubbleMine: '#222D3E', onPrimary: '#0F1722', rgb: '143,170,208' },
  },
  violet: {
    label: 'Vjollcë',
    light: { primary: '#6A5A8E', primaryHover: '#5B4D7B', primaryLight: '#F2F0F6', primaryTint: '#E8E4F0', bubbleMine: '#E6E1EF', onPrimary: '#FFFFFF', rgb: '106,90,142' },
    dark: { primary: '#A99BC9', primaryHover: '#B8ACD3', primaryLight: '#221F2B', primaryTint: '#2C283A', bubbleMine: '#2A2637', onPrimary: '#17131F', rgb: '169,155,201' },
  },
  olive: {
    label: 'Ulli',
    light: { primary: '#5B6A2E', primaryHover: '#4D5A27', primaryLight: '#F3F4EC', primaryTint: '#E9ECDD', bubbleMine: '#E6EAD8', onPrimary: '#FFFFFF', rgb: '91,106,46' },
    dark: { primary: '#AAB18E', primaryHover: '#B7BD9E', primaryLight: '#22241E', primaryTint: '#2C2F26', bubbleMine: '#292C23', onPrimary: '#15170F', rgb: '170,177,142' },
  },
  rose: {
    label: 'Rozë',
    light: { primary: '#9A5468', primaryHover: '#84485A', primaryLight: '#F7EFF2', primaryTint: '#F0E3E8', bubbleMine: '#EFDFE5', onPrimary: '#FFFFFF', rgb: '154,84,104' },
    dark: { primary: '#D39AAB', primaryHover: '#DCAAB9', primaryLight: '#2A2024', primaryTint: '#36282D', bubbleMine: '#33262B', onPrimary: '#24121A', rgb: '211,154,171' },
  },
};
export type AccentKey = keyof typeof ACCENTS;

type ColorKey = keyof typeof LIGHT | Exclude<keyof AccentSet, 'rgb'>;
const KEYS = [...Object.keys(LIGHT), 'primary', 'primaryHover', 'primaryLight', 'primaryTint', 'bubbleMine', 'onPrimary'] as ColorKey[];
const WEB = Platform.OS === 'web';
const cssName = (k: string) => '--fx-' + k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());

/** The full set of colours for one mode + accent (accent decides the "teal" ground too). */
function palette(mode: 'light' | 'dark', accent: AccentKey): Record<string, string> {
  const base = mode === 'dark' ? DARK : LIGHT;
  const a = (ACCENTS[accent] ?? ACCENTS.teal)[mode];
  const ground =
    mode === 'dark'
      ? { gTealTop: a.primaryLight, gTealBottom: '#17191D', gTealLow: `rgba(${a.rgb},0.34)`, gTealHigh: `rgba(${a.rgb},0.14)` }
      : { gTealTop: a.primaryLight, gTealBottom: '#F4F1EA', gTealLow: `rgba(${a.rgb},0.22)`, gTealHigh: '#F3E7D2' };
  return { ...base, ...a, ...ground };
}

/** Phones: what the person chose (Settings → Pamja), read before any style exists. */
function nativeChoice(): { mode: 'light' | 'dark'; accent: AccentKey } {
  let theme = 'light';
  let accent: string = 'teal';
  try {
    const p = JSON.parse(getItemSync('foundly.prefs') ?? '{}') as { theme?: string; accent?: string };
    theme = p.theme ?? 'light';
    accent = p.accent ?? 'teal';
  } catch {
    // nothing saved yet
  }
  const dark = theme === 'dark' || (theme === 'system' && Appearance.getColorScheme() === 'dark');
  return { mode: dark ? 'dark' : 'light', accent: (accent in ACCENTS ? accent : 'teal') as AccentKey };
}

const NATIVE = WEB ? null : nativeChoice();
/** Phones: the mode the app started in (status bar, maps, keyboard). Web: always 'light' here; CSS decides. */
export const nativeMode: 'light' | 'dark' = NATIVE?.mode ?? 'light';
const NATIVE_PALETTE = NATIVE ? palette(NATIVE.mode, NATIVE.accent) : null;
const INK_RGB = nativeMode === 'dark' ? '233,235,238' : '43,47,54';
const TINT_RGB = NATIVE ? ACCENTS[NATIVE.accent][NATIVE.mode].rgb : '40,112,106';

/** Phones: the same CSS variables the website uses, for Tailwind classes (root layout applies them with nativewind's vars()). */
export const NATIVE_VARS: Record<string, string> | null = NATIVE_PALETTE
  ? Object.fromEntries([
      ...KEYS.map((k) => [cssName(k), NATIVE_PALETTE[k]]),
      ...Array.from({ length: 95 }, (_, i) => [`--fx-ink-${i + 1}`, `rgba(${INK_RGB},${(i + 1) / 100})`]),
      ...Array.from({ length: 95 }, (_, i) => [`--fx-tint-${i + 1}`, `rgba(${TINT_RGB},${(i + 1) / 100})`]),
    ])
  : null;

export const colors = Object.fromEntries(KEYS.map((k) => [k, WEB ? `var(${cssName(k)})` : NATIVE_PALETTE![k]])) as Record<ColorKey, string>;

/** Hairlines and shadows in the ink colour at a given strength (0–1). */
export const ink = (a: number) => (WEB ? `var(--fx-ink-${Math.round(a * 100)})` : `rgba(${INK_RGB},${a})`);
/** The accent colour at a given strength (0–1), e.g. focus glows and selected borders. */
export const tint = (a: number) => (WEB ? `var(--fx-tint-${Math.round(a * 100)})` : `rgba(${TINT_RGB},${a})`);

/** CSS custom properties for one mode + accent (used by lib/appearance.ts on the web). */
export function themeVars(mode: 'light' | 'dark', accent: AccentKey): string {
  const a = (ACCENTS[accent] ?? ACCENTS.teal)[mode];
  const inkRgb = mode === 'dark' ? '233,235,238' : '43,47,54';
  const lines: string[] = [];
  for (const [k, v] of Object.entries(palette(mode, accent))) if (k !== 'rgb') lines.push(`${cssName(k)}:${v}`);
  for (let i = 1; i <= 95; i++) {
    lines.push(`--fx-ink-${i}:rgba(${inkRgb},${i / 100})`, `--fx-tint-${i}:rgba(${a.rgb},${i / 100})`);
  }
  return lines.join(';');
}

// taste-skill "round" radius scale: controls 10, panels 16, cards and frames 24; buttons are pills.
export const radius = { sm: 10, md: 16, lg: 24, xl: 24, pill: 999 } as const;

// Instrument Sans (the landing page's dealt type): 500 for headings and labels, 400 for text, never bolder.
export const font = {
  regular: 'InstrumentSans_400Regular',
  medium: 'InstrumentSans_500Medium',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 } as const;

// Panel look shared with the landing page's UI fragments: white, hairline border, soft long shadow.
export const panel = {
  backgroundColor: colors.card,
  borderWidth: 1,
  borderColor: ink(0.08),
  borderRadius: 16,
  boxShadow: '0 1px 2px rgba(43,47,54,0.04), 0 18px 36px -24px rgba(43,47,54,0.30)',
} as const;

// Type scale: display and titles at 500 with tight tracking (landing: -0.028em), text at 400.
export const type = {
  display: { fontSize: 34, lineHeight: 38, fontFamily: font.medium, letterSpacing: -1, color: colors.text },
  title: { fontSize: 28, lineHeight: 32, fontFamily: font.medium, letterSpacing: -0.8, color: colors.text },
  h2: { fontSize: 19, lineHeight: 24, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text },
  body: { fontFamily: font.regular, fontSize: 15, color: colors.text },
  label: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  small: { fontFamily: font.regular, fontSize: 13, color: colors.muted },
};

/** The seven big cities, shown first as quick choices. */
export const CITIES = ['Prishtinë', 'Prizren', 'Pejë', 'Gjakovë', 'Ferizaj', 'Gjilan', 'Mitrovicë'] as const;

/** Every municipality of Kosovo, A–Z, for the "other city" search. */
export const ALL_CITIES: string[] = [
  'Deçan', 'Dragash', 'Drenas', 'Ferizaj', 'Fushë Kosovë', 'Gjakovë', 'Gjilan', 'Graçanicë', 'Han i Elezit', 'Istog',
  'Junik', 'Kaçanik', 'Kamenicë', 'Klinë', 'Kllokot', 'Leposaviq', 'Lipjan', 'Malishevë', 'Mamushë', 'Mitrovicë',
  'Mitrovicë e Veriut', 'Novobërdë', 'Obiliq', 'Partesh', 'Pejë', 'Podujevë', 'Prishtinë', 'Prizren', 'Rahovec', 'Ranillug',
  'Shtërpcë', 'Shtime', 'Skënderaj', 'Suharekë', 'Viti', 'Vushtrri', 'Zubin Potok', 'Zveçan',
];

/** Kinds of items. Keys are stored in the database; old keys stay valid. */
export const CATEGORIES: { key: string; label: string }[] = [
  { key: 'dokumente', label: 'Dokumente' },
  { key: 'portofol', label: 'Portofol' },
  { key: 'kartela', label: 'Kartela bankare' },
  { key: 'celesa', label: 'Çelësa' },
  { key: 'telefon', label: 'Telefon' },
  { key: 'kompjuter', label: 'Laptop / Tablet' },
  { key: 'canta', label: 'Çanta' },
  { key: 'veshje', label: 'Veshje' },
  { key: 'bizhuteri', label: 'Bizhuteri / Ora' },
  { key: 'syze', label: 'Syze' },
  { key: 'kafshe', label: 'Kafshë' },
  { key: 'femije', label: 'Gjëra fëmijësh' },
  { key: 'biciklete', label: 'Biçikletë / Skuter' },
  { key: 'libra', label: 'Libra / Shkollë' },
  { key: 'cader', label: 'Çadër' },
  { key: 'tjeter', label: 'Tjetër' },
];
