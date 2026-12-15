import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type PressableStateCallbackType, type ViewStyle } from 'react-native';

import { colors, font, radius, tint } from '@/theme';

type Variant = 'primary' | 'secondary' | 'danger' | 'dangerOutline';
// react-native-web adds `hovered` to the pressable state
type State = PressableStateCallbackType & { hovered?: boolean; focused?: boolean };

/** Pill button (taste-skill "pill" look): it steps up 1px on hover and presses in on click. */
export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  small,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  icon?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  style?: ViewStyle;
}) {
  const v = VARIANTS[variant];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={(state: State) => [
        styles.base,
        small && styles.small,
        { backgroundColor: v.bg, borderColor: v.border },
        state.hovered && !state.pressed && { transform: [{ translateY: -1 }], backgroundColor: v.hover },
        state.pressed && { transform: [{ scale: 0.97 }] },
        // keyboard focus: the brand ring instead of the browser's black outline
        state.focused && ({ outlineStyle: 'none', boxShadow: `0 0 0 3px #FFFFFF, 0 0 0 5px ${tint(0.55)}` } as object),
        disabled && { opacity: 0.5 },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={v.text} />
      ) : (
        <View style={styles.row}>
          {icon}
          <Text numberOfLines={1} style={[styles.label, small && styles.smallLabel, { color: v.text }]}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const VARIANTS: Record<Variant, { bg: string; border: string; text: string; hover: string }> = {
  primary: { bg: colors.primary, border: colors.primary, text: colors.onPrimary, hover: colors.primaryHover },
  secondary: { bg: colors.border, border: colors.border, text: colors.text, hover: colors.borderHover },
  danger: { bg: colors.lost, border: colors.lost, text: colors.onPrimary, hover: colors.lostHover },
  dangerOutline: { bg: colors.card, border: colors.lost, text: colors.lost, hover: colors.lostBg },
};

const styles = StyleSheet.create({
  base: { height: 52, borderRadius: radius.pill, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  small: { height: 44, borderWidth: 1, paddingHorizontal: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontSize: 16, fontFamily: font.medium },
  smallLabel: { fontSize: 13, fontFamily: font.medium },
});
