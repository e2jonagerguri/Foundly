import { t } from './i18n';

/**
 * Turns any error into something a person can read.
 * Normal users never see technical text (server messages, SQL, migration names, English errors);
 * admins see the plain sentence plus the technical detail, so they can fix the cause.
 */

let adminNow = false;
/** Set by the auth provider when the signed-in profile changes. */
export function setAdminNow(v: boolean) {
  adminNow = v;
}

const GENERIC = 'Diçka nuk shkoi. Provo sërish pas pak.';

// Server/client messages we recognise → what the user is told.
const KNOWN: [RegExp, string][] = [
  [/failed to fetch|network|load failed|networkerror|timeout/i, 'Nuk ka lidhje. Kontrollo internetin dhe provo sërish.'],
  [/jwt|refresh token|session (not found|expired)|not authenticated|auth session missing/i, 'Seanca skadoi. Hyr sërish.'],
  [/blocked accounts?|is_blocked/i, 'Llogaria jote është bllokuar. Shkruaj te “Siguria dhe ndihma” nëse mendon se është gabim.'],
  [/row-level security|permission denied|not allowed|only admins|insufficient/i, 'Nuk ke leje për këtë veprim.'],
  [/duplicate key|already exists|unique constraint/i, 'Kjo ekziston tashmë.'],
  [/items_title/i, 'Emri i sendit duhet të ketë 2 deri në 150 shkronja.'],
  [/items_description/i, 'Përshkrimi mund të ketë deri në 3000 shkronja.'],
  [/items_question/i, 'Pyetja e verifikimit mund të ketë deri në 300 shkronja.'],
  [/items_location/i, 'Vendi mund të ketë deri në 300 shkronja.'],
  [/items_photos_max/i, 'Mund të shtosh deri në 3 foto.'],
  [/items_no_document_photos/i, 'Përditësimi i databazës për fotot e dokumenteve mungon. Ekzekuto migrimin “15 Post limits”.'],
  [/too long|value too long|check constraint|violates check/i, 'Teksti është shumë i gjatë ose shumë i shkurtër.'],
  [/rate limit|too many requests|429/i, 'Shumë kërkesa njëherësh. Prit pak dhe provo sërish.'],
  [/payload too large|entity too large|file size/i, 'Fotoja është shumë e madhe. Zgjidh një më të vogël.'],
  [/photo path .* does not belong/i, 'Kjo foto nuk mund të përdoret këtu.'],
  [/owner cannot be changed/i, 'Nuk ke leje për këtë veprim.'],
];

/** Things only an admin should read (setup steps, internals). */
const TECHNICAL = /ekzekuto migrim|migrimin|supabase|sql|function|schema|column|relation|edge|deploy|undefined|null|\bcode\b|status \d{3}/i;

/** A sentence we wrote ourselves in Albanian (from the app or from the database rules): safe to show. */
function ours(message: string): boolean {
  return /[ëçË]/.test(message) && !TECHNICAL.test(message);
}

export function friendly(raw: string | null | undefined): string {
  const message = (raw ?? '').trim();
  if (!message) return t(GENERIC);
  if (ours(message)) return message;
  const hit = KNOWN.find(([re]) => re.test(message));
  const plain = hit ? t(hit[1]) : t(GENERIC);
  return adminNow && !hit?.[1].startsWith('Nuk ka lidhje') ? `${plain} (${message})` : plain;
}

/** For setup problems (a missing migration and the like): the user gets a calm sentence, the admin gets the instruction. */
export function setupError(adminText: string): Error {
  return new Error(adminNow ? adminText : t('Kjo veçori nuk është gati ende. Provo më vonë.'));
}
