import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { colors, font } from '@/theme';

type Hover = PressableStateCallbackType & { hovered?: boolean };

const WEEKDAYS = ['E diel', 'E hënë', 'E martë', 'E mërkurë', 'E enjte', 'E premte', 'E shtunë'];
const WEEKDAYS_SHORT = ['Die', 'Hën', 'Mar', 'Mër', 'Enj', 'Pre', 'Sht'];
const MONTHS_SHORT = ['Jan', 'Shk', 'Mar', 'Pri', 'Maj', 'Qer', 'Kor', 'Gus', 'Sht', 'Tet', 'Nën', 'Dhj'];
const STEP = 30; // minutes between time slots
const WEEKS_BACK = 4;

/** Parts of the day; each opens 12 half-hour slots. */
const PERIODS = [
  { key: 'morning', label: 'Mëngjes', from: 6 },
  { key: 'afternoon', label: 'Pasdite', from: 12 },
  { key: 'evening', label: 'Mbrëmje', from: 18 },
  { key: 'night', label: 'Natën', from: 0 },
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

const periodOf = (minutes: number) => PERIODS.find((p) => minutes >= p.from * 60 && minutes < p.from * 60 + 360) ?? PERIODS[0];

const dayDate = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  return d;
};

/** "Sot", "Dje" or "E premte, 11 Dhj" */
function dayName(offset: number) {
  if (offset === 0) return 'Sot';
  if (offset === 1) return 'Dje';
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
  const now = nowMinutes();
  const isToday = value.dayOffset === 0;

  // the 7 days of the shown week, oldest on the left
  const days = Array.from({ length: 7 }, (_, i) => week * 7 + (6 - i));
  const first = dayDate(days[0]!);
  const last = dayDate(days[6]!);
  const weekTitle =
    week === 0 ? 'Këtë javë' : week === 1 ? 'Java e kaluar' : `${first.getDate()} ${MONTHS_SHORT[first.getMonth()]} – ${last.getDate()} ${MONTHS_SHORT[last.getMonth()]}`;

  const p = PERIODS.find((x) => x.key === period)!;
  const slots = Array.from({ length: 12 }, (_, i) => p.from * 60 + i * STEP);
  const future = (min: number) => isToday && min > now;

  function pickDay(o: number) {
    // keep the time unless it would be in the future
    const minutes = o === 0 && value.minutes > now ? Math.floor(now / STEP) * STEP : value.minutes;
    onChange({ dayOffset: o, minutes });
    if (o === 0) setPeriod(periodOf(minutes).key);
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
          {dayName(value.dayOffset)} · rreth {hhmm(value.minutes)}
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.weekBar}>
          <Pressable
            role="button"
            aria-label="Java më parë"
            disabled={week >= WEEKS_BACK - 1}
            onPress={() => setWeek((w) => w + 1)}
            style={(s: Hover) => [styles.arrow, week >= WEEKS_BACK - 1 && styles.off, s.hovered && styles.hover]}>
            <ChevronLeft size={20} color={colors.text} />
          </Pressable>
          <Text style={styles.weekTitle}>{weekTitle}</Text>
          <Pressable
            role="button"
            aria-label="Java më pas"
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
                <Text style={[styles.dayTop, on && styles.onText]}>{o === 0 ? 'Sot' : WEEKDAYS_SHORT[d.getDay()]}</Text>
                <Text style={[styles.dayNum, on && styles.onText]}>{d.getDate()}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.periods} role="radiogroup" aria-label="Pjesa e ditës">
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

      <View style={styles.slots} role="radiogroup" aria-label="Ora">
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
      {isToday && <Text style={styles.hint}>Orët që s’kanë ardhur ende nuk zgjidhen.</Text>}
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
  const day = diff === 0 ? 'Sot' : diff === 1 ? 'Dje' : `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
  return `${day} rreth orës ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

const line = 'rgba(43,47,54,0.12)';

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  label: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  readback: { fontSize: 14, fontFamily: font.medium, color: colors.primary },

  card: { borderRadius: 16, borderWidth: 1, borderColor: line, backgroundColor: colors.card, padding: 8, gap: 6 },
  weekBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  weekTitle: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  days: { flexDirection: 'row', gap: 4 },
  day: { flex: 1, minWidth: 0, minHeight: 58, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 2 },
  dayOn: { backgroundColor: colors.primary },
  dayTop: { fontSize: 12, fontFamily: font.medium, color: colors.muted },
  dayNum: { fontSize: 18, fontFamily: font.medium, letterSpacing: -0.3, color: colors.text },

  periods: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: 14, backgroundColor: '#ECECE8' },
  period: { flex: 1, minWidth: 0, minHeight: 52, borderRadius: 10, alignItems: 'center', justifyContent: 'center', gap: 1 },
  periodOn: { backgroundColor: colors.card, boxShadow: '0 1px 2px rgba(43,47,54,0.08), 0 4px 10px -6px rgba(43,47,54,0.3)' } as object,
  periodHover: { backgroundColor: 'rgba(255,255,255,0.55)' },
  periodText: { fontSize: 14, fontFamily: font.medium, color: '#545A65' },
  periodHours: { fontSize: 12, fontFamily: font.regular, color: '#545A65' },
  periodTextOn: { color: colors.text },

  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slot: { flexGrow: 1, flexBasis: '22%', minHeight: 44, borderRadius: 999, borderWidth: 1, borderColor: line, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  slotOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  slotText: { fontSize: 15, fontFamily: font.medium, color: colors.text },

  onText: { color: colors.onPrimary },
  hover: { backgroundColor: '#F1F1EE' },
  off: { opacity: 0.35 },
  hint: { fontSize: 13, fontFamily: font.regular, color: colors.muted },
});
