import type { Item, Profile, Report } from './types';

// Sample data used only in demo mode (no Supabase keys yet). Changes live in memory.
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

export const DEMO_USER_ID = 'u-arta';
export const DEMO_ADMIN_ID = 'u-admin';

const profiles: Profile[] = [
  { id: 'u-arta', full_name: 'Arta Krasniqi', city: 'Prishtinë', role: 'user', is_blocked: false, created_at: ago(60 * 24 * 30) },
  { id: 'u-blerim', full_name: 'Blerim Hoxha', city: 'Prishtinë', role: 'user', is_blocked: false, created_at: ago(60 * 24 * 20) },
  { id: 'u-dren', full_name: 'Dren Morina', city: 'Prizren', role: 'user', is_blocked: false, created_at: ago(60 * 24 * 12) },
  { id: 'u-liridona', full_name: 'Liridona Shala', city: 'Pejë', role: 'user', is_blocked: false, created_at: ago(60 * 24 * 9) },
  { id: 'u-gjetes', full_name: 'gjetes_123', city: 'Prishtinë', role: 'user', is_blocked: false, created_at: ago(60 * 24 * 5) },
  { id: 'u-admin', full_name: 'Admin', city: 'Prishtinë', role: 'admin', is_blocked: false, created_at: ago(60 * 24 * 40) },
];

const base = {
  photos: [] as string[],
  current_holder: null,
  verification_question: null,
  hide_personal_details: false,
};

const items: Item[] = [
  { ...base, id: 1, owner_id: 'u-arta', kind: 'lost', title: 'Portofol i zi lëkure', category: 'portofol', city: 'Prishtinë', location_text: 'Rr. Nëna Terezë', happened_at: ago(150), status: 'approved', created_at: ago(120),
    description: 'Portofol i zi prej lëkure me letërnjoftim, patentë shoferi dhe dy kartela bankare. E kam humbur rrugës nga Sheshi Skënderbeu deri te Katedralja.' },
  { ...base, id: 2, owner_id: 'u-blerim', kind: 'found', title: 'Çelësat e veturës (VW)', category: 'celesa', city: 'Prishtinë', location_text: 'Lagjja Dardania, pranë parkut', happened_at: ago(320), status: 'approved', created_at: ago(300),
    description: 'Tufë çelësash me logo të VW dhe një varëse. I gjeta në bankën e parkut.', current_holder: 'finder', verification_question: 'Çfarë ngjyre ka varësja?' },
  { ...base, id: 3, owner_id: 'u-dren', kind: 'lost', title: 'Qen i vogël kafe – “Luna”', category: 'kafshe', city: 'Prizren', location_text: 'Shadërvan', happened_at: ago(60 * 26), status: 'approved', created_at: ago(60 * 25),
    description: 'Qene e vogël, ngjyrë kafe, me qafore të kuqe. I përgjigjet emrit Luna. Ka mikroçip.' },
  { ...base, id: 4, owner_id: 'u-liridona', kind: 'found', title: 'Letërnjoftim (ID)', category: 'dokumente', city: 'Prishtinë', location_text: 'Stacioni i autobusëve', happened_at: ago(60 * 28), status: 'approved', created_at: ago(60 * 27),
    description: 'Letërnjoftim i gjetur te stacioni. E kam dorëzuar në polici.', current_holder: 'police', hide_personal_details: true },
  { ...base, id: 5, owner_id: 'u-liridona', kind: 'lost', title: 'Telefon Samsung A54', category: 'telefon', city: 'Pejë', location_text: 'Qendra', happened_at: ago(200), status: 'pending', created_at: ago(180),
    description: 'Samsung A54 ngjyrë vjollcë, me mbështjellës transparent.' },
  { ...base, id: 6, owner_id: 'u-gjetes', kind: 'found', title: 'iPhone 13 i gjetur', category: 'telefon', city: 'Prishtinë', location_text: 'Qendra', happened_at: ago(60 * 50), status: 'approved', created_at: ago(60 * 48),
    description: 'E gjeta një iPhone 13 blu. Për ta marrë mbrapsht, pronari duhet të paguajë 50€ shpërblim paraprakisht.', current_holder: 'finder' },
];

const reports: Report[] = [
  { id: 1, item_id: 6, reporter_id: 'u-liridona', reason: 'Kërkon para para kthimit', comment: 'Më kërkoi 50€ në mesazh para se të ma tregonte telefonin.', status: 'open', created_at: ago(170) },
  { id: 2, item_id: 6, reporter_id: 'u-dren', reason: 'Kërkon para para kthimit', comment: 'I njëjti person ka bërë të njëjtën gjë edhe me një postim tjetër.', status: 'open', created_at: ago(125) },
];

export const demo = { profiles, items, reports, nextItemId: 7 };

const listeners = new Set<() => void>();
export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export function emit() {
  listeners.forEach((fn) => fn());
}
