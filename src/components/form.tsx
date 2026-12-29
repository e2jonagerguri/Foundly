import { ArrowBigUpDash, Check, Eye, EyeOff } from 'lucide-react-native';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View, type PressableStateCallbackType, type TextInputProps } from 'react-native';

import { t } from '@/lib/i18n';
import { colors, font, ink, panel, radius, tint } from '@/theme';

type HoverState = PressableStateCallbackType & { hovered?: boolean };

/**
 * Labelled text input: hairline border, accent ring on focus, optional hint under it.
 * `password` hides what's typed and adds an eye button to show or hide it.
 */
export function Field({ label, hint, multiline, onFocus, onBlur, style, password, maxLength, ...props }: { label: string; hint?: string; password?: boolean } & TextInputProps) {
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  // Caps Lock warning on password fields (keyboards often don't show it). Web only: phones show capitals on their keyboard.
  const isPassword = !!password || props.secureTextEntry !== undefined;
  const [caps, setCaps] = useState(false);
  useEffect(() => {
    if (!isPassword || !focused || Platform.OS !== 'web') return;
    const check = (e: KeyboardEvent | MouseEvent) => typeof e.getModifierState === 'function' && setCaps(e.getModifierState('CapsLock'));
    window.addEventListener('keydown', check);
    window.addEventListener('keyup', check);
    window.addEventListener('mousedown', check);
    return () => {
      window.removeEventListener('keydown', check);
      window.removeEventListener('keyup', check);
      window.removeEventListener('mousedown', check);
    };
  }, [isPassword, focused]);
  // the counter appears once the text gets close to the limit
  const used = typeof props.value === 'string' ? props.value.length : 0;
  const near = !!maxLength && used >= maxLength * 0.8;
  const id = 'f' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View className="gap-2">
      <Text nativeID={id} className="text-[14px] font-strong text-text">
        {label}
      </Text>
      <View>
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
          maxLength={maxLength}
          {...(password
            ? {
                secureTextEntry: !visible,
                autoCapitalize: 'none' as const,
                autoCorrect: false,
              }
            : null)}
          style={[styles.input, multiline && styles.multiline, focused && styles.inputFocus, password && { paddingRight: 52 }, style]}
        />
        {password && (
          <Pressable
            role="button"
            aria-label={visible ? t('Fshihe fjalëkalimin') : t('Shfaq fjalëkalimin')}
            aria-pressed={visible}
            onPress={() => setVisible((v) => !v)}
            hitSlop={6}
            style={(s: HoverState) => [styles.eye, s.hovered && { backgroundColor: colors.wash }]}>
            {visible ? <EyeOff size={20} color={colors.textSoft} /> : <Eye size={20} color={colors.textSoft} />}
          </Pressable>
        )}
      </View>
      {isPassword && caps && focused && (
        <View className="flex-row items-center gap-1.5" role="alert">
          <ArrowBigUpDash size={16} color={colors.lost} />
          <Text className="text-[13px] font-strong text-lost">{t('Caps Lock është i ndezur')}</Text>
        </View>
      )}
      {(hint || near) && (
        <View className="flex-row gap-3">
          <Text className="flex-1 text-[13px] font-body text-muted">{hint ?? ''}</Text>
          {near && (
            <Text className={`text-[13px] font-body ${used >= maxLength! ? 'text-lost' : 'text-muted'}`} aria-live="polite">
              {used}/{maxLength}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

/** A titled group of form fields on a white panel. */
export function FormSection({ title, note, children, grow }: { title: string; note?: string; children: ReactNode; grow?: boolean }) {
  return (
    <View className="p-[18px] gap-4" style={[styles.section, grow && { flexGrow: 1 }]}>
      <View style={{ gap: 2 }}>
        <Text className="text-[17px] font-strong tracking-[-0.3px] text-text">{title}</Text>
        {note && <Text className="text-[13px] font-body text-muted">{note}</Text>}
      </View>
      {children}
    </View>
  );
}

/** Two or three option switch. */
export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View className="flex-row gap-1 p-1 rounded-full bg-track" accessibilityRole="tablist">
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
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: ink(0.14),
    borderRadius: radius.sm,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: font.regular,
    fontSize: 16,
    color: colors.text,
  },
  inputFocus: {
    borderColor: colors.primary,
    boxShadow: `0 0 0 3px ${tint(0.18)}`,
    outlineStyle: 'none',
  } as object,
  multiline: { minHeight: 104, textAlignVertical: 'top' },
  eye: {
    position: 'absolute',
    right: 6,
    top: 0,
    bottom: 0,
    marginVertical: 'auto',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: { ...panel },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
    borderRadius: radius.pill,
  },
  segmentHover: { backgroundColor: colors.wash },
  segmentOn: {
    backgroundColor: colors.card,
    boxShadow: '0 1px 2px rgba(43,47,54,0.08), 0 4px 12px -6px rgba(43,47,54,0.25)',
  },
  segmentText: {
    fontSize: 14,
    fontFamily: font.medium,
    color: colors.textSoft,
  },
  segmentTextOn: { color: colors.text },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    minHeight: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: ink(0.12),
    backgroundColor: colors.card,
  },
  chipHover: { borderColor: ink(0.28) },
  chipOn: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  chipText: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  chipTextOn: { color: colors.primary },
});
