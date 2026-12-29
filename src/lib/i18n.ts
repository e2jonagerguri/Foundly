import { EN_CLAIM, EN_HELP, EN_MORE, EN_PAGES, EN_RESET } from './i18n-en-pages';
import { getPrefs, usePrefs } from './prefs';

/**
 * Albanian is the app's own language: every text is written in Albanian and used as its own key.
 * `t('Ballina')` gives "Home" when English is chosen in Settings, and the Albanian text otherwise
 * (also for any text that has no English yet). `{name}` placeholders are filled from `vars`.
 */
const EN_BASE: Record<string, string> = {
  // navigation
  Ballina: 'Home',
  Mesazhet: 'Messages',
  Profili: 'Profile',
  Posto: 'Post',
  'Posto një send': 'Post an item',
  'Paneli i adminit': 'Admin panel',
  Cilësimet: 'Settings',
  '{n} të palexuara': '{n} unread',

  // home
  'Përshëndetje, {name}': 'Hello, {name}',
  Përshëndetje: 'Hello',
  'Ke humbur apo ke gjetur diçka? Postimi del pasi ta kontrollojë një admin.': 'Lost or found something? Your post goes live once an admin has checked it.',
  'Kërko postimet': 'Search posts',
  'Sende, kafshë, dokumente…': 'Items, pets, documents…',
  'Të gjitha': 'All',
  'Të humbura': 'Lost',
  'Të gjetura': 'Found',
  'Gjithë Kosova': 'All of Kosovo',
  'Qyteti: {city}': 'City: {city}',
  'Shfaq postimet nga': 'Show posts from',
  'Postimet e fundit': 'Latest posts',
  'Nuk u ngarkuan postimet: {error}': 'Posts could not load: {error}',
  'Asnjë postim këtu': 'No posts here',
  'Provo një fjalë tjetër, një qytet tjetër, ose posto vetë sendin.': 'Try another word or city, or post the item yourself.',

  // tags
  Humbur: 'Lost',
  Gjetur: 'Found',
  'Në pritje': 'Pending',
  Aktiv: 'Live',
  Refuzuar: 'Rejected',
  'U kthye': 'Returned',

  // time
  tani: 'just now',
  '{n} min më parë': '{n} min ago',
  '{n} orë më parë': '{n} h ago',
  dje: 'yesterday',
  '{n} ditë më parë': '{n} days ago',
  Sot: 'Today',
  Dje: 'Yesterday',

  // profile
  'Anëtar/e që nga {date}': 'Member since {date}',
  'Ndrysho profilin': 'Edit profile',
  'Postimet e mia': 'My posts',
  Aktive: 'Live',
  'U kthyen': 'Returned',
  'Jo publike': 'Not public',
  'postime gjithsej': 'posts in total',
  'presin miratimin': 'awaiting approval',
  'sende u kthyen': 'items returned',
  'Asnjë postim këtu ende': 'No posts here yet',
  'Kur poston një send që ke humbur ose gjetur, e sheh këtu dhe e ndjek deri sa të kthehet.': 'When you post something you lost or found, it shows here so you can follow it until it is returned.',
  'Asnjë postim në këtë grup.': 'No posts in this group.',
  'Dil nga llogaria': 'Sign out',
  'Siguria dhe ndihma': 'Safety and help',
  'Si funksionon kontrolli dhe si të takohesh në mënyrë të sigurt': 'How checking works and how to meet safely',
  'Bisedat për sendet e tua': 'Chats about your items',
  'Llogaria, fjalëkalimi, pamja dhe gjuha': 'Account, password, appearance and language',
  'Miratime, raportime dhe përdorues': 'Approvals, reports and users',

  // settings
  Llogaria: 'Account',
  'Emri dhe mbiemri': 'Full name',
  Qyteti: 'City',
  Email: 'Email',
  'Ruaj': 'Save',
  'Ruaj ndryshimet': 'Save changes',
  'Profili u ruajt': 'Profile saved',
  'Ndrysho email-in': 'Change email',
  Ndrysho: 'Change',
  'Tjetër qytet': 'Other city',
  'Email-i i ri': 'New email',
  'Të dërgojmë një lidhje konfirmimi te adresa e re. Email-i ndryshon pasi ta hapësh.': 'We send a confirmation link to the new address. Your email changes once you open it.',
  'Dërgo lidhjen': 'Send link',
  'Kontrollo email-in e ri': 'Check your new email',
  'Hape lidhjen që të dërguam për ta konfirmuar ndryshimin.': 'Open the link we sent to confirm the change.',
  Siguria: 'Security',
  'Ndrysho fjalëkalimin': 'Change password',
  'Fjalëkalimi i tanishëm': 'Current password',
  'Fjalëkalimi i ri': 'New password',
  'Përsërite fjalëkalimin e ri': 'Repeat the new password',
  'Të paktën 8 shenja.': 'At least 8 characters.',
  'Fjalëkalimet nuk përputhen.': 'The passwords do not match.',
  'Fjalëkalimi u ndryshua': 'Password changed',
  'Dil nga të gjitha pajisjet': 'Sign out everywhere',
  'Del nga çdo telefon dhe kompjuter ku je i kyçur, edhe nga ky.': 'Signs you out of every phone and computer, this one too.',
  'Dil kudo': 'Sign out everywhere',
  'Dil nga të gjitha pajisjet?': 'Sign out of all devices?',
  Pamja: 'Appearance',
  Tema: 'Theme',
  'E çelët': 'Light',
  'E errët': 'Dark',
  'Si pajisja': 'Match device',
  'Ngjyra kryesore': 'Accent colour',
  'Ngjyra e butonave, lidhjeve dhe zgjedhjeve.': 'The colour of buttons, links and selections.',
  'Tema e errët dhe ngjyrat vlejnë tani në web. Në aplikacionin e telefonit vijnë së shpejti.': 'Dark theme and colours work on the web now. They come to the phone app soon.',
  Gjuha: 'Language',
  Shqip: 'Shqip',
  English: 'English',
  'Anglishtja është ende në përgatitje: disa faqe mbeten në shqip.': 'English is still being prepared: some pages stay in Albanian.',
  'Zona e rrezikut': 'Danger zone',
  'Fshi llogarinë': 'Delete account',
  'Fshihen llogaria, postimet, fotot dhe bisedat e tua. Nuk kthehet mbrapsht.': 'Your account, posts, photos and chats are deleted. This cannot be undone.',
  'Fshi llogarinë tënde?': 'Delete your account?',
  'Shkruaj FSHI për ta konfirmuar.': 'Type FSHI to confirm.',
  'Fshi përgjithmonë': 'Delete for good',
  Anulo: 'Cancel',
  'Llogaria u fshi': 'Account deleted',
  'Veprimi dështoi': 'Something went wrong',
  'Ruhet në këtë pajisje': 'Saved on this device',
  'Adminët nuk mund ta fshijnë llogarinë nga këtu.': 'Admins cannot delete their account from here.',
  Kthehu: 'Back',
};

const EN: Record<string, string> = { ...EN_BASE, ...EN_PAGES, ...EN_MORE, ...EN_HELP, ...EN_RESET, ...EN_CLAIM };

export type Lang = 'sq' | 'en';

/**
 * Albanian text → the reader's language. A key may carry a context after "|" (e.g. "Përdorues|roli")
 * when one Albanian word needs two English ones; the context is never shown.
 */
export function t(text: string, vars?: Record<string, string | number>): string {
  const bare = text.includes('|') ? text.slice(0, text.indexOf('|')) : text;
  let out = getPrefs().lang === 'en' ? (EN[text] ?? EN[bare] ?? bare) : bare;
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, String(v));
  return out;
}

/** In components: re-renders when the language changes. */
export function useT() {
  usePrefs();
  return t;
}
