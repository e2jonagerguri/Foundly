import { t } from './i18n';
/**
 * In-app messages instead of the browser's grey alert boxes.
 * `notify` shows a small toast; `confirm` opens a yes/no dialog. Both are drawn by <FeedbackHost /> in the root layout.
 */

export type Tone = 'success' | 'error' | 'info';

export type ToastAction = { label: string; onPress: () => void };
export type Toast = { id: number; title: string; message?: string; tone: Tone; action?: ToastAction };
export type ConfirmRequest = { title: string; message: string; yesLabel: string; danger: boolean; onYes: () => void };

type Listener = { toast: (t: Toast) => void; confirm: (c: ConfirmRequest) => void };
let host: Listener | null = null;
let nextId = 1;

export function setFeedbackHost(l: Listener | null) {
  host = l;
}

const looksLikeError = (title: string) => /dështoi|nuk u|gabim|s’u|nuk mund/i.test(title);

/** A short message that disappears by itself. */
export function notify(title: string, message?: string, tone?: Tone, action?: ToastAction) {
  const t: Toast = { id: nextId++, title, message, tone: tone ?? (looksLikeError(title) ? 'error' : 'success'), action };
  if (host) host.toast(t);
  else if (typeof window !== 'undefined' && 'alert' in window) window.alert(message ? `${title}\n\n${message}` : title);
}

/** Asks before doing something; `danger` paints the yes button red (deleting, reporting). */
export function confirm(title: string, message: string, onYes: () => void, yesLabel = t('Po'), danger = true) {
  if (host) host.confirm({ title, message, yesLabel, danger, onYes });
  else if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`)) onYes();
}
