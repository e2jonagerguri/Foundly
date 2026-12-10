// Foundly design tokens – same values as the "Foundly Colors" variables in Figma.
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

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 } as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 } as const;

export const type = {
  title: { fontSize: 24, fontWeight: '700' as const, color: colors.text },
  h2: { fontSize: 18, fontWeight: '700' as const, color: colors.text },
  body: { fontSize: 15, color: colors.text },
  label: { fontSize: 14, fontWeight: '600' as const, color: colors.text },
  small: { fontSize: 13, color: colors.muted },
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
