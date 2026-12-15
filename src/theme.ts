// Foundly design tokens – same values as the "Foundly Colors" variables in Figma and the landing page.
export const colors = {
  primary: '#28706A',
  primaryLight: '#EDF5F3',
  lost: '#B04A3F',
  lostBg: '#FBEEEC',
  found: '#2F6F4D',
  foundBg: '#EAF5EE',
  bg: '#F7F7F5',
  card: '#FFFFFF',
  border: '#E8E8E4',
  text: '#2B2F36',
  muted: '#686E7A', // 4.9:1 on bg: labels and meta only; text people read uses `text` (7:1+)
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

// Panel look shared with the landing page's UI fragments: white, hairline border, soft long shadow.
export const panel = {
  backgroundColor: '#FFFFFF',
  borderWidth: 1,
  borderColor: 'rgba(43,47,54,0.08)',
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
