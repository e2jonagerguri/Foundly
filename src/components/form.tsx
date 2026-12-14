import { Check } from 'lucide-react-native';
import { useId, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type PressableStateCallbackType, type TextInputProps } from 'react-native';

import { colors, font, panel, radius } from '@/theme';

type HoverState = PressableStateCallbackType & { hovered?: boolean };

/** Labelled text input: hairline border, accent ring on focus, optional hint under it. */
export function Field({ label, hint, multiline, onFocus, onBlur, style, ...props }: { label: string; hint?: string } & TextInputProps) {
  const [focused, setFocused] = useState(false);
  const id = 'f' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View style={styles.field}>
      <Text nativeID={id} style={styles.label}>
        {label}
      </Text>
      <TextInput
        aria-labelledby={id}
        placeholderTextColor={colors.muted}
        multiline={multiline}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        {...props}
        style={[styles.input, multiline && styles.multiline, focused && styles.inputFocus, style]}
      />
      {hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

/** A titled group of form fields on a white panel. */
export function FormSection({ title, note, children, grow }: { title: string; note?: string; children: ReactNode; grow?: boolean }) {
  return (
    <View style={[styles.section, grow && { flexGrow: 1 }]}>
      <View style={{ gap: 2 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {note && <Text style={styles.hint}>{note}</Text>}
      </View>
      {children}
    </View>
  );
}

/** Two or three option switch. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segmented} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={(s: HoverState) => [styles.segment, on && styles.segmentOn, !on && s.hovered && styles.segmentHover]}>
            <Text style={[styles.segmentText, on && styles.segmentTextOn]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Selectable pill (e.g. "Me mua", "Te Policia"). */
export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      role="radio"
      aria-checked={!!selected}
      style={(s: HoverState) => [styles.chip, selected && styles.chipOn, !selected && s.hovered && styles.chipHover, s.pressed && { transform: [{ scale: 0.97 }] }]}>
      {selected && <Check size={14} color={colors.primary} />}
      <Text style={[styles.chipText, selected && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: { gap: 8 },
  label: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  hint: { fontSize: 13, fontFamily: font.regular, color: colors.muted },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(43,47,54,0.14)',
    borderRadius: radius.sm,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: font.regular,
    fontSize: 16,
    color: colors.text,
  },
  inputFocus: { borderColor: colors.primary, boxShadow: '0 0 0 3px rgba(40,112,106,0.18)', outlineStyle: 'none' } as object,
  multiline: { minHeight: 104, textAlignVertical: 'top' },
  section: { ...panel, padding: 18, gap: 16 },
  sectionTitle: { fontSize: 17, fontFamily: font.medium, letterSpacing: -0.3, color: colors.text },
  segmented: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: radius.pill, backgroundColor: '#ECECE8' },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 40, borderRadius: radius.pill },
  segmentHover: { backgroundColor: 'rgba(255,255,255,0.55)' },
  segmentOn: { backgroundColor: colors.card, boxShadow: '0 1px 2px rgba(43,47,54,0.08), 0 4px 12px -6px rgba(43,47,54,0.25)' },
  segmentText: { fontSize: 14, fontFamily: font.medium, color: '#545A65' },
  segmentTextOn: { color: colors.text },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    minHeight: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(43,47,54,0.12)',
    backgroundColor: colors.card,
  },
  chipHover: { borderColor: 'rgba(43,47,54,0.28)' },
  chipOn: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  chipText: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  chipTextOn: { color: colors.primary },
});
