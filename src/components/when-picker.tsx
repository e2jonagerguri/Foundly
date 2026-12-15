import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { colors, font, ink } from '@/theme';
import { t } from '@/lib/i18n';
import { getPrefs } from '@/lib/prefs';

type Hover = PressableStateCallbackType & { hovered?: boolean };

// The language is read when the page loads (changing it in Settings reloads the page).
const EN = getPrefs().lang === 'en';
const WEEKDAYS = EN ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : ['E diel', 'E hënë', 'E martë', 'E mërkurë', 'E enjte', 'E premte', 'E shtunë'];
const WEEKDAYS_SHORT = EN ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['Die', 'Hën', 'Mar', 'Mër', 'Enj', 'Pre', 'Sht'];
const MONTHS_SHORT = EN ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] : ['Jan', 'Shk', 'Mar', 'Pri', 'Maj', 'Qer', 'Kor', 'Gus', 'Sht', 'Tet', 'Nën', 'Dhj'];
const STEP = 30; // minutes between time slots
const WEEKS_BACK = 53; // a year back
const MONTHS = EN ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] : ['Janar', 'Shkurt', 'Mars', 'Prill', 'Maj', 'Qershor', 'Korrik', 'Gusht', 'Shtator', 'Tetor', 'Nëntor', 'Dhjetor'];
const WEEK_HEAD = EN ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['Hën', 'Mar', 'Mër', 'Enj', 'Pre', 'Sht', 'Die'];

/** Parts of the day; each opens 12 half-hour slots. */
const PERIODS = [
  { key: 'morning', label: t('Mëngjes'), from: 6 },
  { key: 'afternoon', label: t('Pasdite'), from: 12 },
  { key: 'evening', label: t('Mbrëmje'), from: 18 },
  { key: 'night', label: t('Natën'), from: 0 },
] as const;
type PeriodKey = (typeof PERIODS)[number]['key'];

const pad2 = (n: number) => String(n).padStart(2, '0');
const hhmm = (min: number) => `${pad2(Math.floor(min / 60))}:${pad2(min % 60)}`;

export type WhenValue = { dayOffset: number; minutes: number };

function nowMinutes() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

/** Now, rounded down to the half hour. */
export function nowWhen(): WhenValue {
  return { dayOffset: 0, minutes: Math.floor(nowMinutes() / STEP) * STEP };
}

export function whenToDate(v: WhenValue): Date {
  const d = new Date();
  d.setDate(d.getDate() - v.dayOffset);
  d.setHours(Math.floor(v.minutes / 60), v.minutes % 60, 0, 0);
  return d;
}

/** A saved date back into the picker's value (for editing a post). */
export function dateToWhen(iso: string | null | undefined): WhenValue {
  if (!iso) return nowWhen();
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return nowWhen();
  return { dayOffset: Math.max(0, offsetOf(d)), minutes: Math.floor((d.getHours() * 60 + d.getMinutes()) / STEP) * STEP };
}

const periodOf = (minutes: number) => PERIODS.find((p) => minutes >= p.from * 60 && minutes < p.from * 60 + 360) ?? PERIODS[0];

const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const offsetOf = (d: Date) => Math.round((startOf(new Date()) - startOf(d)) / 86_400_000);

const dayDate = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  return d;
};

/** "Sot", "Dje" or "E premte, 11 Dhj" */
function dayName(offset: number) {
  if (offset === 0) return t('Sot');
  if (offset === 1) return t('Dje');
  const d = dayDate(offset);
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

/**
 * "When": a week strip (today on the right, earlier weeks with the arrows),
 * a part of the day, then a half-hour slot. Two or three taps; nothing in the future can be picked.
 */
export function WhenPicker({ label, value, onChange }: { label: string; value: WhenValue; onChange: (v: WhenValue) => void }) {
  const [week, setWeek] = useState(() => Math.floor(value.dayOffset / 7));
  const [period, setPeriod] = useState<PeriodKey>(() => periodOf(value.minutes).key);
  const [calendar, setCalendar] = useState(false);
  const now = nowMinutes();
  const isToday = value.dayOffset === 0;

  // the 7 days of the shown week, oldest on the left
  const days = Array.from({ length: 7 }, (_, i) => week * 7 + (6 - i));
  const first = dayDate(days[0]!);
  const last = dayDate(days[6]!);
  const weekTitle =
    week === 0
      ? t('Këtë javë')
      : week === 1
        ? t('Java e kaluar')
        : `${first.getDate()} ${MONTHS_SHORT[first.getMonth()]} – ${last.getDate()} ${MONTHS_SHORT[last.getMonth()]}`;

  const p = PERIODS.find((x) => x.key === period)!;
  const slots = Array.from({ length: 12 }, (_, i) => p.from * 60 + i * STEP);
  const future = (min: number) => isToday && min > now;

  function pickDay(o: number) {
    // keep the time unless it would be in the future
    const minutes = o === 0 && value.minutes > now ? Math.floor(now / STEP) * STEP : value.minutes;
    onChange({ dayOffset: o, minutes });
    if (o === 0) setPeriod(periodOf(minutes).key);
    setWeek(Math.floor(o / 7));
  }

  function pickPeriod(k: PeriodKey) {
    setPeriod(k);
    const np = PERIODS.find((x) => x.key === k)!;
    const inside = value.minutes >= np.from * 60 && value.minutes < np.from * 60 + 360;
    if (!inside) {
      // jump to the period's middle, or the latest allowed slot today
      let m = np.from * 60 + 180;
      if (isToday && m > now) m = Math.max(np.from * 60, Math.floor(now / STEP) * STEP);
      onChange({ ...value, minutes: m });
    }
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Text style={styles.label} nativeID="when-label">
          {label}
        </Text>
        <Text style={styles.readback} aria-live="polite">
          {dayName(value.dayOffset)} · {t('rreth {time}', { time: hhmm(value.minutes) })}
        </Text>
      </View>

      {calendar ? (
        <MonthCalendar
          selected={value.dayOffset}
          onPick={(o) => {
            pickDay(o);
            setCalendar(false);
          }}
          onClose={() => setCalendar(false)}
        />
      ) : (
        <View style={styles.card}>
          <View style={styles.weekBar}>
            <Pressable
              role="button"
              aria-label={t('Java më parë')}
              disabled={week >= WEEKS_BACK - 1}
              onPress={() => setWeek((w) => w + 1)}
              style={(s: Hover) => [styles.arrow, week >= WEEKS_BACK - 1 && styles.off, s.hovered && styles.hover]}>
              <ChevronLeft size={20} color={colors.text} />
            </Pressable>
            <Pressable
              role="button"
              aria-label={t('Hap kalendarin')}
              onPress={() => setCalendar((c) => !c)}
              style={(s: Hover) => [styles.calBtn, s.hovered && styles.hover]}>
              <CalendarDays size={16} color={colors.primary} />
              <Text style={styles.weekTitle}>{weekTitle}</Text>
            </Pressable>
            <Pressable
              role="button"
              aria-label={t('Java më pas')}
              disabled={week === 0}
              onPress={() => setWeek((w) => w - 1)}
              style={(s: Hover) => [styles.arrow, week === 0 && styles.off, s.hovered && styles.hover]}>
              <ChevronRight size={20} color={colors.text} />
            </Pressable>
          </View>
          <View style={styles.days} role="radiogroup" aria-labelledby="when-label">
            {days.map((o) => {
              const d = dayDate(o);
              const on = value.dayOffset === o;
              return (
                <Pressable
                  key={o}
                  role="radio"
                  aria-checked={on}
                  aria-label={dayName(o)}
                  onPress={() => pickDay(o)}
                  style={(s: Hover) => [styles.day, on && styles.dayOn, !on && s.hovered && styles.hover]}>
                  <Text style={[styles.dayTop, on && styles.onText]}>{o === 0 ? t('Sot') : WEEKDAYS_SHORT[d.getDay()]}</Text>
                  <Text style={[styles.dayNum, on && styles.onText]}>{d.getDate()}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      <View style={styles.periods} role="radiogroup" aria-label={t('Pjesa e ditës')}>
        {PERIODS.map((x) => {
          const on = period === x.key;
          const disabled = isToday && x.from * 60 > now;
          return (
            <Pressable
              key={x.key}
              role="radio"
              aria-checked={on}
              disabled={disabled}
              onPress={() => pickPeriod(x.key)}
              style={(s: Hover) => [styles.period, on && styles.periodOn, disabled && styles.off, !on && !disabled && s.hovered && styles.periodHover]}>
              <Text style={[styles.periodText, on && styles.periodTextOn]}>{x.label}</Text>
              <Text style={[styles.periodHours, on && styles.periodTextOn]}>
                {pad2(x.from)}–{pad2((x.from + 6) % 24)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.slots} role="radiogroup" aria-label={t('Ora')}>
        {slots.map((m) => {
          const on = value.minutes === m;
          const disabled = future(m);
          return (
            <Pressable
              key={m}
              role="radio"
              aria-checked={on}
              disabled={disabled}
              onPress={() => onChange({ ...value, minutes: m })}
              style={(s: Hover) => [styles.slot, on && styles.slotOn, disabled && styles.off, !on && !disabled && s.hovered && styles.hover]}>
              <Text style={[styles.slotText, on && styles.onText]}>{hhmm(m)}</Text>
            </Pressable>
          );
        })}
      </View>
      {isToday && <Text style={styles.hint}>{t('Orët që s’kanë ardhur ende nuk zgjidhen.')}</Text>}
    </View>
  );
}

/** A month grid (Monday first). Any past day up to a year back; future days are off. */
function MonthCalendar({ selected, onPick, onClose }: { selected: number; onPick: (offset: number) => void; onClose: () => void }) {
  const sel = dayDate(selected);
  const [ym, setYm] = useState({ y: sel.getFullYear(), m: sel.getMonth() });
  const today = new Date();
  const isThisMonth = ym.y === today.getFullYear() && ym.m === today.getMonth();
  const monthsBack = (today.getFullYear() - ym.y) * 12 + (today.getMonth() - ym.m);

  const firstDay = new Date(ym.y, ym.m, 1);
  const lead = (firstDay.getDay() + 6) % 7; // Monday = 0
  const daysIn = new Date(ym.y, ym.m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);

  const move = (delta: number) => setYm(({ y, m }) => ({ y: m + delta < 0 ? y - 1 : m + delta > 11 ? y + 1 : y, m: (m + delta + 12) % 12 }));

  return (
    <View style={styles.card}>
      <View style={styles.weekBar}>
        <Pressable
          role="button"
          aria-label={t('Muaji më parë')}
          disabled={monthsBack >= 12}
          onPress={() => move(-1)}
          style={(s: Hover) => [styles.arrow, monthsBack >= 12 && styles.off, s.hovered && styles.hover]}>
          <ChevronLeft size={20} color={colors.text} />
        </Pressable>
        <Text style={styles.monthTitle}>
          {MONTHS[ym.m]} {ym.y}
        </Text>
        <View style={{ flexDirection: 'row' }}>
          <Pressable
            role="button"
            aria-label={t('Muaji më pas')}
            disabled={isThisMonth}
            onPress={() => move(1)}
            style={(s: Hover) => [styles.arrow, isThisMonth && styles.off, s.hovered && styles.hover]}>
            <ChevronRight size={20} color={colors.text} />
          </Pressable>
          <Pressable role="button" aria-label={t('Mbyll kalendarin')} onPress={onClose} style={(s: Hover) => [styles.arrow, s.hovered && styles.hover]}>
            <X size={18} color={colors.text} />
          </Pressable>
        </View>
      </View>
      <View style={styles.gridRow}>
        {WEEK_HEAD.map((h) => (
          <Text key={h} style={styles.gridHead}>
            {h}
          </Text>
        ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, r) => (
        <View key={r} style={styles.gridRow} role="radiogroup">
          {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
            if (!d) return <View key={`e${i}`} style={styles.cell} />;
            const date = new Date(ym.y, ym.m, d);
            const o = offsetOf(date);
            const disabled = o < 0 || o > 366;
            const on = o === selected;
            const isTodayCell = o === 0;
            return (
              <Pressable
                key={d}
                role="radio"
                aria-checked={on}
                aria-label={dayName(o >= 0 ? o : 0)}
                disabled={disabled}
                onPress={() => onPick(o)}
                style={(s: Hover) => [
                  styles.cell,
                  styles.cellBtn,
                  isTodayCell && !on && styles.cellToday,
                  on && styles.dayOn,
                  disabled && styles.off,
                  !on && !disabled && s.hovered && styles.hover,
                ]}>
                <Text style={[styles.cellText, on && styles.onText]}>{d}</Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** "E hënë, 14 Dhj rreth orës 14:30" for the item page. */
export function describeWhen(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const diff = Math.round(
    (new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86_400_000,
  );
  const day = diff === 0 ? t('Sot') : diff === 1 ? t('Dje') : `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
  return t('{day} rreth orës {time}', { day, time: `${pad2(d.getHours())}:${pad2(d.getMinutes())}` });
}

const line = ink(0.12);

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  label: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  readback: { fontSize: 14, fontFamily: font.medium, color: colors.primary },

  card: { borderRadius: 16, borderWidth: 1, borderColor: line, backgroundColor: colors.card, padding: 8, gap: 6 },
  weekBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  weekTitle: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  calBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 999 },
  monthTitle: { flex: 1, textAlign: 'center', fontSize: 16, fontFamily: font.medium, color: colors.text },
  gridRow: { flexDirection: 'row', gap: 4 },
  gridHead: { flex: 1, textAlign: 'center', fontSize: 12, fontFamily: font.medium, color: colors.muted, paddingVertical: 4 },
  cell: { flex: 1, minWidth: 0, height: 44 },
  cellBtn: { borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cellToday: { borderWidth: 1, borderColor: colors.primary },
  cellText: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  days: { flexDirection: 'row', gap: 4 },
  day: { flex: 1, minWidth: 0, minHeight: 58, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 2 },
  dayOn: { backgroundColor: colors.primary },
  dayTop: { fontSize: 12, fontFamily: font.medium, color: colors.muted },
  dayNum: { fontSize: 18, fontFamily: font.medium, letterSpacing: -0.3, color: colors.text },

  periods: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: 14, backgroundColor: colors.track },
  period: { flex: 1, minWidth: 0, minHeight: 52, borderRadius: 10, alignItems: 'center', justifyContent: 'center', gap: 1 },
  periodOn: { backgroundColor: colors.card, boxShadow: '0 1px 2px rgba(43,47,54,0.08), 0 4px 10px -6px rgba(43,47,54,0.3)' } as object,
  periodHover: { backgroundColor: colors.wash },
  periodText: { fontSize: 14, fontFamily: font.medium, color: colors.textSoft },
  periodHours: { fontSize: 12, fontFamily: font.regular, color: colors.textSoft },
  periodTextOn: { color: colors.text },

  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slot: {
    flexGrow: 1,
    flexBasis: '22%',
    minHeight: 44,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: line,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  slotText: { fontSize: 15, fontFamily: font.medium, color: colors.text },

  onText: { color: colors.onPrimary },
  hover: { backgroundColor: colors.hover },
  off: { opacity: 0.35 },
  hint: { fontSize: 13, fontFamily: font.regular, color: colors.muted },
});
