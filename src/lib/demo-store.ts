import type { Claim, ConversationRow, Item, Message, Profile, Report, SupportRequest } from './types';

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
  { ...base, id: 1, owner_id: 'u-arta', kind: 'lost', title: 'Portofol i zi lëkure', category: 'portofol', city: 'Prishtinë', location_text: 'Rr. Nëna Terezë', lat: 42.6611, lng: 21.1617, happened_at: ago(150), status: 'approved', created_at: ago(120),
    description: 'Portofol i zi prej lëkure me letërnjoftim, patentë shoferi dhe dy kartela bankare. E kam humbur rrugës nga Sheshi Skënderbeu deri te Katedralja.' },
  { ...base, id: 2, owner_id: 'u-blerim', kind: 'found', title: 'Çelësat e veturës (VW)', category: 'celesa', city: 'Prishtinë', location_text: 'Lagjja Dardania, pranë parkut', lat: 42.6527, lng: 21.1592, happened_at: ago(320), status: 'approved', created_at: ago(300),
    description: 'Tufë çelësash me logo të VW dhe një varëse. I gjeta në bankën e parkut.', current_holder: 'finder', verification_question: 'Çfarë ngjyre ka varësja?' },
  { ...base, id: 3, owner_id: 'u-dren', kind: 'lost', title: 'Qen i vogël kafe – “Luna”', category: 'kafshe', city: 'Prizren', location_text: 'Shadërvan', lat: 42.2094, lng: 20.7401, happened_at: ago(60 * 26), status: 'approved', created_at: ago(60 * 25),
    description: 'Qene e vogël, ngjyrë kafe, me qafore të kuqe. I përgjigjet emrit Luna. Ka mikroçip.' },
  { ...base, id: 4, owner_id: 'u-liridona', kind: 'found', title: 'Letërnjoftim (ID)', category: 'dokumente', city: 'Prishtinë', location_text: 'Stacioni i autobusëve', lat: 42.6455, lng: 21.144, happened_at: ago(60 * 28), status: 'approved', created_at: ago(60 * 27),
    description: 'Letërnjoftim i gjetur te stacioni. E kam dorëzuar në polici.', current_holder: 'police', hide_personal_details: true },
  { ...base, id: 5, owner_id: 'u-liridona', kind: 'lost', title: 'Telefon Samsung A54', category: 'telefon', city: 'Pejë', location_text: 'Qendra', lat: 42.6593, lng: 20.2887, happened_at: ago(200), status: 'pending', created_at: ago(180),
    description: 'Samsung A54 ngjyrë vjollcë, me mbështjellës transparent.' },
  { ...base, id: 6, owner_id: 'u-gjetes', kind: 'found', title: 'iPhone 13 i gjetur', category: 'telefon', city: 'Prishtinë', location_text: 'Qendra', lat: 42.6625, lng: 21.1655, happened_at: ago(60 * 50), status: 'approved', created_at: ago(60 * 48),
    description: 'E gjeta një iPhone 13 blu. Për ta marrë mbrapsht, pronari duhet të paguajë 50€ shpërblim paraprakisht.', current_holder: 'finder' },
  { ...base, id: 7, owner_id: 'u-arta', kind: 'found', title: 'Syze dielli në kuti', category: 'syze', city: 'Prishtinë', location_text: 'Sheshi Skënderbeu', lat: 42.6608, lng: 21.1625, happened_at: ago(60 * 7), status: 'approved', created_at: ago(60 * 6),
    description: 'Syze dielli në një kuti të vogël. I gjeta në një stol te sheshi.', current_holder: 'finder', verification_question: 'Çfarë shkruan brenda kutisë?' },
];

// demo only: `?many=1` in the address adds 60 posts, to try the pages
if (typeof window !== 'undefined' && window.location?.search?.includes('many=1')) {
  const cats = ['celesa', 'telefon', 'portofol', 'canta', 'dokumente', 'syze'];
  const cities = ['Prishtinë', 'Prizren', 'Pejë', 'Gjakovë', 'Ferizaj'];
  for (let n = 0; n < 60; n++) {
    items.push({ ...base, id: 100 + n, owner_id: n % 3 ? 'u-blerim' : 'u-arta', kind: n % 2 ? 'lost' : 'found', title: `Postim prove ${n + 1}`, category: cats[n % cats.length], city: cities[n % cities.length], location_text: null, lat: null, lng: null, happened_at: ago(60 * (n + 3)), status: n % 7 === 0 ? 'pending' : 'approved', created_at: ago(60 * (n + 2)), description: 'Postim për provë.' });
  }
}

const reports: Report[] = [
  { id: 1, item_id: 6, reporter_id: 'u-liridona', reason: 'money', comment: 'Më kërkoi 50€ në mesazh para se të ma tregonte telefonin.', status: 'open', created_at: ago(170), share_chat: true, conversation_id: 4 },
  { id: 2, item_id: 6, reporter_id: 'u-dren', reason: 'money', comment: 'I njëjti person ka bërë të njëjtën gjë edhe me një postim tjetër.', status: 'open', created_at: ago(125) },
  // a person report: the poster (Arta) reports the person who claimed her post
  { id: 3, item_id: 7, reporter_id: 'u-arta', reported_user_id: 'u-liridona', reason: 'not_owner', comment: 'Përshkrimi i kutisë nuk përputhet me syzet që gjeta.', status: 'open', created_at: ago(5), share_chat: true, conversation_id: 3 },
];

// Two sample chats for Arta: she writes to Blerim about his found keys, and Dren writes about her lost wallet.
const conversations: ConversationRow[] = [
  { id: 1, item_id: 2, user_a: 'u-blerim', user_b: 'u-arta', a_read_at: ago(40), b_read_at: ago(60), a_delivered_at: ago(40), b_delivered_at: ago(41), last_message_at: ago(42) },
  { id: 3, item_id: 7, user_a: 'u-arta', user_b: 'u-liridona', a_read_at: ago(10), b_read_at: ago(9), a_delivered_at: ago(10), b_delivered_at: ago(9), last_message_at: ago(9) },
  { id: 2, item_id: 1, user_a: 'u-arta', user_b: 'u-dren', a_read_at: ago(200), b_read_at: ago(15), a_delivered_at: ago(200), b_delivered_at: ago(15), last_message_at: ago(15) },
  // shared with report 1 (asks for money)
  { id: 4, item_id: 6, user_a: 'u-gjetes', user_b: 'u-liridona', a_read_at: ago(175), b_read_at: ago(172), a_delivered_at: ago(175), b_delivered_at: ago(172), last_message_at: ago(176) },
];

const messages: Message[] = [
  { id: 101, conversation_id: 4, sender_id: 'u-liridona', body: 'Përshëndetje, mendoj se është telefoni im. Ka një ngjitëse me hënë prapa.', created_at: ago(180) },
  { id: 102, conversation_id: 4, sender_id: 'u-gjetes', body: 'Mund të jetë. Por pa 50€ shpërblim nuk ta tregoj fare.', created_at: ago(178) },
  { id: 103, conversation_id: 4, sender_id: 'u-liridona', body: 'Kjo nuk është në rregull, po e raportoj.', created_at: ago(176) },
  { id: 1, conversation_id: 1, sender_id: 'u-arta', body: 'Përshëndetje! Mendoj se janë çelësat e mi të veturës, i humba dje te parku.', created_at: ago(70) },
  { id: 2, conversation_id: 1, sender_id: 'u-arta', body: 'Kanë logon e VW dhe një varëse.', created_at: ago(69) },
  { id: 3, conversation_id: 1, sender_id: 'u-blerim', body: 'Përshëndetje Arta. Po, kanë një varëse. Çfarë ngjyre është varësja?', created_at: ago(42) },
  { id: 5, conversation_id: 3, sender_id: 'u-liridona', body: 'Përshëndetje! Mendoj se janë syzet e mia, i humba dje te sheshi.', created_at: ago(9) },
  { id: 4, conversation_id: 2, sender_id: 'u-dren', body: 'Tungjatjeta, a kishte karta brenda portofoli? Pashë një të zi afër Grand Hotelit.', created_at: ago(15) },
];

const supportRequests: SupportRequest[] = [
  {
    id: 1,
    user_id: 'u-arta',
    topic: 'post',
    message: 'Postimi im për portofolin pret prej disa orësh. A duhet të ndryshoj diçka?',
    status: 'answered',
    admin_reply: 'Përshëndetje Arta, postimi u miratua tani. Faleminderit për durimin!',
    answered_at: ago(100),
    created_at: ago(160),
  },
];

const claims: Claim[] = [{ id: 1, item_id: 7, conversation_id: 3, claimant_id: 'u-liridona', answer: 'Brenda kutisë shkruan “Optika Vision, Pejë”.', answer_where: 'Te sheshi Skënderbeu, afër shatërvanit', answer_when: 'Dje pasdite, rreth orës 17', status: 'pending', decided_at: null, created_at: ago(8) },
  { id: 2, item_id: 1, conversation_id: 2, claimant_id: 'u-dren', answer: 'Brenda ka një foto të vogël dhe një biletë kinemaje.', answer_where: 'Afër Grand Hotelit, në trotuar', answer_when: 'Dje në mbrëmje, rreth orës 20', status: 'pending', decided_at: null, created_at: ago(14) },
];

// demo rows for the admin "Tjetër" page
const otherChoices: { context: 'category' | 'city' | 'city_filter' | 'report_reason' | 'person_reason' | 'help_topic'; kind: 'click' | 'submit'; value: string | null; created_at: string }[] = [
  ...['Karrocë fëmijësh', 'Karrocë fëmijësh', 'Karrocë fëmijësh', 'Biçikletë', 'Biçikletë', 'Kuletë monedhash', 'Kapele', 'Patina elektrike', 'Patina elektrike'].map((v, i) => ({ context: 'category' as const, kind: 'submit' as const, value: v, created_at: ago(60 * (i + 2)) })),
  ...Array.from({ length: 14 }, (_, i) => ({ context: 'category' as const, kind: 'click' as const, value: null, created_at: ago(60 * i) })),
  ...['Hani i Elezit', 'Kaçanik', 'Kaçanik', 'Shtërpcë'].map((v, i) => ({ context: 'city' as const, kind: 'submit' as const, value: v, created_at: ago(90 * (i + 1)) })),
  ...Array.from({ length: 6 }, (_, i) => ({ context: 'city' as const, kind: 'click' as const, value: null, created_at: ago(80 * i) })),
  { context: 'report_reason', kind: 'click', value: null, created_at: ago(30) },
  { context: 'report_reason', kind: 'submit', value: 'Postimi ka numër telefoni në foto', created_at: ago(29) },
  { context: 'help_topic', kind: 'click', value: null, created_at: ago(200) },
  { context: 'help_topic', kind: 'submit', value: null, created_at: ago(199) },
];

export const demo = { profiles, items, reports, conversations, messages, supportRequests, claims, otherChoices, nextItemId: 8, nextConversationId: 4, nextMessageId: 6, nextSupportId: 2, nextClaimId: 3 };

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
