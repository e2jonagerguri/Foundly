/**
 * Builds the Supabase Auth email templates from the React Email files in /emails.
 *
 *   npm run emails:build    →  supabase/templates/<name>.html  (+ subjects.md)
 *   npm run emails:dev      →  live preview at http://localhost:3001
 *
 * Each file holds the Albanian and the English email. Supabase picks one with the user's
 * language (user_metadata.lang, set by the app): English when it is "en", Albanian otherwise.
 * The {{ .X }} placeholders are Supabase's; it fills them in when it sends the email.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { render } from 'react-email';
import type { ComponentType } from 'react';

import Confirmation from '../emails/confirmation';
import EmailChange from '../emails/email_change';
import EmailChanged from '../emails/email_changed';
import Invite from '../emails/invite';
import MagicLink from '../emails/magic_link';
import PasswordChanged from '../emails/password_changed';
import Reauthentication from '../emails/reauthentication';
import Recovery from '../emails/recovery';
import { copy, type Lang } from '../emails/components/copy';

// Supabase's template variables, passed in as plain props
const go = {
  url: '{{ .ConfirmationURL }}',
  site: '{{ .SiteURL }}',
  token: '{{ .Token }}',
  email: '{{ .Email }}',
  newEmail: '{{ .NewEmail }}',
  oldEmail: '{{ .OldEmail }}',
};

// name in Supabase → [template file, component, its Supabase dashboard label]
const templates: [keyof typeof copy, ComponentType<any>, string][] = [
  ['confirmation', Confirmation, 'Confirm sign up'],
  ['recovery', Recovery, 'Reset password'],
  ['email_change', EmailChange, 'Change email address'],
  ['magic_link', MagicLink, 'Magic link'],
  ['invite', Invite, 'Invite user'],
  ['reauthentication', Reauthentication, 'Reauthentication'],
  ['password_changed', PasswordChanged, 'Security → Password changed'],
  ['email_changed', EmailChanged, 'Security → Email address changed'],
];

const IF_EN = '{{ if eq .Data.lang "en" }}';
const out = join(process.cwd(), 'supabase/templates');

/** Drops React's empty <!-- --> markers: smaller files, nothing visible changes. */
const strip = (h: string) => h.replace(/<!--[\s\S]*?-->/g, '');

async function html(C: ComponentType<any>, lang: Lang) {
  // the Supabase placeholders only use letters, dots, spaces and braces, so React leaves them as they are
  return strip(await render(<C lang={lang} {...go} />));
}

async function main() {
  const subjects: string[] = ['# Email subjects for Supabase', '', 'Paste each subject into the Subject field of its template.', ''];
  for (const [name, C, label] of templates) {
    const [sq, en] = [await html(C, 'sq'), await html(C, 'en')];
    const file = `${IF_EN}${en}{{ else }}${sq}{{ end }}\n`;
    writeFileSync(join(out, `${name}.html`), file);
    const s = copy[name];
    subjects.push(`## ${label} (${name}.html)`, '', '```', `${IF_EN}${s.en.subject}{{ else }}${s.sq.subject}{{ end }}`, '```', '');
    console.log(`${name}.html  ${(Buffer.byteLength(file) / 1024).toFixed(1)} KB`);
  }
  writeFileSync(join(out, 'subjects.md'), subjects.join('\n'));

  // previews with sample data, for checking how they look
  const sample = { url: 'https://gjejsendin.com/reset-password?token=8f3a1c', site: 'https://foundly-ruby-phi.vercel.app', token: '482913', email: 'arta@shembull.com', newEmail: 'arta.k@shembull.com', oldEmail: 'arta@shembull.com' };
  for (const [name, C] of templates) for (const lang of ['sq', 'en'] as Lang[]) writeFileSync(join('/tmp/email-preview', `${name}.${lang}.html`), strip(await render(<C lang={lang} {...sample} />)));
}

main();
