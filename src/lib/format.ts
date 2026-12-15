import { getPrefs } from './prefs';
import { t } from './i18n';

const MONTHS_SQ = ['Janar', 'Shkurt', 'Mars', 'Prill', 'Maj', 'Qershor', 'Korrik', 'Gusht', 'Shtator', 'Tetor', 'Nëntor', 'Dhjetor'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const month = (i: number) => (getPrefs().lang === 'en' ? MONTHS_EN : MONTHS_SQ)[i]!;

export function timeAgo(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return t('tani');
  if (minutes < 60) return t('{n} min më parë', { n: minutes });
  const hours = Math.round(minutes / 60);
  if (hours < 24) return t('{n} orë më parë', { n: hours });
  const days = Math.round(hours / 24);
  if (days === 1) return t('dje');
  return t('{n} ditë më parë', { n: days });
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()} ${month(d.getMonth())} ${d.getFullYear()}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || '?';
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/** "14:05" */
export function clock(iso: string): string {
  const d = new Date(iso);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** "Sot", "Dje" or "12 Dhjetor" — the day heading inside a chat. */
export function dayLabel(iso: string): string {
  const d = new Date(iso);
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(new Date()) - start(d)) / 86_400_000);
  if (diff === 0) return t('Sot');
  if (diff === 1) return t('Dje');
  return `${d.getDate()} ${month(d.getMonth())}${d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : ''}`;
}

/** Short time for a chat list: "14:05" today, "Dje", or "12 Dhj". */
export function listTime(iso: string): string {
  const label = dayLabel(iso);
  if (label === t('Sot')) return clock(iso);
  if (label === t('Dje')) return label;
  const d = new Date(iso);
  return `${d.getDate()} ${month(d.getMonth()).slice(0, 3)}`;
}

/** "Dhjetor 2026" */
export function monthYear(iso: string): string {
  const d = new Date(iso);
  return `${month(d.getMonth())} ${d.getFullYear()}`;
}
