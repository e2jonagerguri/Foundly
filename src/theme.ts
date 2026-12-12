// Foundly design tokens – same values as the "Foundly Colors" variables in Figma and the landing page.
export const colors = {
  primary: '#2F7F74',
  primaryLight: '#EDF5F3',
  lost: '#C25A4E',
  lostBg: '#FBEEEC',
  found: '#3B7F5A',
  foundBg: '#EAF5EE',
  bg: '#F7F7F5',
  card: '#FFFFFF',
  border: '#E8E8E4',
  text: '#2B2F36',
  muted: '#6E7480',
  onPrimary: '#FFFFFF',
} as const;

// taste-skill "round" radius scale: controls 10, panels 16, cards and frames 24; buttons are pills.
export const radius = { sm: 10, md: 16, lg: 24, xl: 24, pill: 999 } as const;

// Instrument Sans (the landing page's dealt type): 500 for headings and labels, 400 for text, never bolder.
export const font = {
  regular: 'InstrumentSans_400Regular',
  medium: 'InstrumentSans_500Medium',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 } as const;

export const type = {
  title: { fontSize: 24, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text },
  h2: { fontSize: 18, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text },
  body: { fontFamily: font.regular, fontSize: 15, color: colors.text },
  label: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  small: { fontFamily: font.regular, fontSize: 13, color: colors.muted },
};

export const CITIES = ['Prishtinë', 'Prizren', 'Pejë', 'Gjakovë', 'Ferizaj', 'Gjilan', 'Mitrovicë'] as const;

export const CATEGORIES: { key: string; label: string }[] = [
  { key: 'dokumente', label: 'Dokumente' },
  { key: 'celesa', label: 'Çelësa' },
  { key: 'portofol', label: 'Portofol' },
  { key: 'telefon', label: 'Telefon / Elektronikë' },
  { key: 'kafshe', label: 'Kafshë' },
  { key: 'canta', label: 'Çanta / Veshje' },
  { key: 'tjeter', label: 'Tjetër' },
];
