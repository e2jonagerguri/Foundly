/**
 * Hides rude words in chat (Albanian and English): the word stays readable in length but is starred out,
 * e.g. "k***". Applied when sending and again when showing, so older messages are covered too.
 * Words are matched whole, so ordinary words like "karta", "pallati" or "qiri" are left alone.
 */
const WORDS = [
  // Albanian
  'pidh\\p{L}*',
  'kar[ie]?',
  'karin',
  'qif\\p{L}*',
  'qij\\p{L}*',
  "t'qifsha",
  'qir',
  'qirsh\\p{L}*',
  'kurv\\p{L}*',
  'lavir\\p{L}*',
  'pall',
  'bythqir\\p{L}*',
  'byth[eë]?',
  'mut[ie]?',
  'mutin',
  'rrot\\p{L}*',
  'budall\\p{L}*',
  'idiot\\p{L}*',
  'kretin\\p{L}*',
  'pis\\p{L}*hane',
  'derr',
  'derri',
  // English
  'fuck\\p{L}*',
  'motherfuck\\p{L}*',
  'shit\\p{L}*',
  'bitch\\p{L}*',
  'asshole\\p{L}*',
  'bastard\\p{L}*',
  'cunt\\p{L}*',
  'dick',
  'whore\\p{L}*',
  'slut\\p{L}*',
];

// Whole words only: not preceded or followed by another letter.
// Older phone JavaScript engines may lack \p{L}; they get a plain letter class instead.
function build(): RegExp {
  try {
    return new RegExp(`(?<!\\p{L})(?:${WORDS.join('|')})(?!\\p{L})`, 'giu');
  } catch {
    const L = '[A-Za-zÇçËëÀ-ÿ]';
    const words = WORDS.map((w) => w.replaceAll('\\p{L}', L));
    return new RegExp(`(^|[^A-Za-zÇçËëÀ-ÿ])(?:${words.join('|')})(?=$|[^A-Za-zÇçËëÀ-ÿ])`, 'gi');
  }
}
const RUDE = build();

const star = (w: string) => w[0] + '*'.repeat(Math.max(2, w.length - 1));

export function cleanText(text: string): string {
  return text.replace(RUDE, (m: string, lead?: string) => {
    // the fallback pattern also captures the character before the word
    if (typeof lead === 'string' && m.startsWith(lead) && RUDE.flags.indexOf('u') === -1) return lead + star(m.slice(lead.length));
    return star(m);
  });
}

export function hasRudeWords(text: string): boolean {
  RUDE.lastIndex = 0;
  const found = RUDE.test(text);
  RUDE.lastIndex = 0;
  return found;
}
