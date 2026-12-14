import { ChevronLeft, ChevronRight, Clock } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { colors, font } from '@/theme';

type Hover = PressableStateCallbackType & { hovered?: boolean };

const WEEKDAYS = ['E diel', 'E hënë', 'E martë', 'E mërkurë', 'E enjte', 'E premte', 'E shtunë'];
const MONTHS_SHORT = ['Jan', 'Shk', 'Mar', 'Pri', 'Maj', 'Qer', 'Kor', 'Gus', 'Sht', 'Tet', 'Nën', 'Dhj'];
const PARTS = [
  { label: 'Mëngjes', h: 8, m: 0 },
  { label: 'Drekë', h: 12, m: 0 },
  { label: 'Pasdite', h: 16, m: 0 },
  { label: 'Mbrëmje', h: 20, m: 0 },
];
const STEP = 15; // minutes

const pad2 = (n: number) => String(n).padStart(2, '0');

export type WhenValue = { dayOffset: number; minutes: number };

/** Now, rounded down to 15 minutes. */
export function nowWhen(): WhenValue {
  const d = new Date();
  return { dayOffset: 0, minutes: Math.floor((d.getHours() * 60 + d.getMinutes()) / STEP) * STEP };
}

export function whenToDate(v: WhenValue): Date {
  const d = new Date();
  d.setDate(d.getDate() - v.dayOffset);
  d.setHours(Math.floor(v.minutes / 60), v.minutes % 60, 0, 0);
  return d;
}

function dayChip(offset: number) {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  const top = offset === 0 ? 'Sot' : offset === 1 ? 'Dje' : WEEKDAYS[d.getDay()]!;
  return { top, bottom: `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}` };
}

/** "When": the last 14 days as chips with weekday names, and a time that starts at now. */
export function WhenPicker({ label, value, onChange }: { label: string; value: WhenValue; onChange: (v: WhenValue) => void }) {
  const [days] = useState(() => Array.from({ length: 14 }, (_, i) => i));
  const nowMin = nowWhen().minutes;
  const maxMinutes = value.dayOffset === 0 ? nowMin : 24 * 60 - STEP;

  const setMinutes = (m: number) => onChange({ ...value, minutes: Math.max(0, Math.min(maxMinutes, m)) });
  const setDay = (dayOffset: number) =>
    onChange({ dayOffset, minutes: dayOffset === 0 ? Math.min(value.minutes, nowMin) : value.minutes });

  const h = Math.floor(value.minutes / 60);
  const m = value.minutes % 60;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label} nativeID="when-label">
        {label}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.days} role="radiogroup" aria-labelledby="when-label">
        {days.map((o) => {
          const c = dayChip(o);
          const on = value.dayOffset === o;
          return (
            <Pressable
              key={o}
              role="radio"
              aria-checked={on}
              onPress={() => setDay(o)}
              style={(s: Hover) => [styles.day, on && styles.dayOn, !on && s.hovered && styles.dayHover]}>
              <Text style={[styles.dayTop, on && styles.onText]}>{c.top}</Text>
              <Text style={[styles.dayBottom, on && styles.onText]}>{c.bottom}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.timeRow}>
        <View style={styles.stepper}>
          <Pressable role="button" aria-label="15 minuta më herët" onPress={() => setMinutes(value.minutes - STEP)} style={(s: Hover) => [styles.stepBtn, s.hovered && styles.dayHover]}>
            <ChevronLeft size={20} color={colors.text} />
          </Pressable>
          <View style={styles.timeBox} aria-live="polite">
            <Clock size={16} color={colors.primary} />
            <Text style={styles.time}>
              {pad2(h)}:{pad2(m)}
            </Text>
          </View>
          <Pressable
            role="button"
            aria-label="15 minuta më vonë"
            disabled={value.minutes >= maxMinutes}
            onPress={() => setMinutes(value.minutes + STEP)}
            style={(s: Hover) => [styles.stepBtn, value.minutes >= maxMinutes && { opacity: 0.4 }, s.hovered && styles.dayHover]}>
            <ChevronRight size={20} color={colors.text} />
          </Pressable>
        </View>
        <View style={styles.parts}>
          {value.dayOffset === 0 && (
            <Pressable role="button" onPress={() => setMinutes(nowMin)} style={(s: Hover) => [styles.part, value.minutes === nowMin && styles.partOn, s.hovered && styles.dayHover]}>
              <Text style={[styles.partText, value.minutes === nowMin && styles.onText]}>Tani</Text>
            </Pressable>
          )}
          {PARTS.filter((p) => value.dayOffset > 0 || p.h * 60 <= nowMin).map((p) => {
            const on = value.minutes === p.h * 60 + p.m;
            return (
              <Pressable key={p.label} role="button" onPress={() => setMinutes(p.h * 60 + p.m)} style={(s: Hover) => [styles.part, on && styles.partOn, !on && s.hovered && styles.dayHover]}>
                <Text style={[styles.partText, on && styles.onText]}>
                  {p.label} {pad2(p.h)}:00
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

/** "E hënë, 14 Dhj rreth 14:30" for the item page. */
export function describeWhen(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const diff = Math.round((new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86_400_000);
  const day = diff === 0 ? 'Sot' : diff === 1 ? 'Dje' : `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
  return `${day} rreth orës ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  label: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  days: { gap: 8, paddingRight: 8 },
  day: { minWidth: 76, minHeight: 56, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(43,47,54,0.12)', backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', gap: 2 },
  dayOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayHover: { backgroundColor: '#F1F1EE' },
  dayTop: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  dayBottom: { fontSize: 13, fontFamily: font.regular, color: colors.text },
  onText: { color: colors.onPrimary },
  timeRow: { gap: 10, alignItems: 'flex-start' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 4, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(43,47,54,0.12)', backgroundColor: colors.card },
  stepBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  timeBox: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 6 },
  time: { fontSize: 20, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text, minWidth: 56, textAlign: 'center' },
  parts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignSelf: 'stretch' },
  part: { minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(43,47,54,0.12)', backgroundColor: colors.card, justifyContent: 'center' },
  partOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  partText: { fontSize: 14, fontFamily: font.medium, color: colors.text },
});
