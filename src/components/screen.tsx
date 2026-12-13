import { ChevronLeft } from 'lucide-react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors, font, type } from '@/theme';

/** Page wrapper: safe area, background, optional scroll, optional fixed footer. */
export function Screen({
  children,
  scroll = true,
  footer,
  edges = ['top'],
}: {
  children: ReactNode;
  scroll?: boolean;
  footer?: ReactNode;
  edges?: Edge[];
}) {
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      <View style={styles.center}>
        {scroll ? (
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.content, { flex: 1 }]}>{children}</View>
        )}
        {footer && <View style={styles.footer}>{footer}</View>}
      </View>
    </SafeAreaView>
  );
}

/** Large page title with an optional line under it and an optional control on the right. */
export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <View style={styles.pageHeader}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={type.title} accessibilityRole="header">
          {title}
        </Text>
        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

export function BackHeader({ title }: { title: string }) {
  return (
    <View style={styles.header}>
      <BackButton />
      <Text style={styles.headerTitle} accessibilityRole="header">
        {title}
      </Text>
    </View>
  );
}

export function BackButton({ floating }: { floating?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Kthehu"
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
      style={(s: PressableStateCallbackType & { hovered?: boolean }) => [
        styles.back,
        floating && styles.backFloating,
        s.hovered && { transform: [{ translateY: -1 }] },
        s.pressed && { transform: [{ scale: 0.95 }] },
      ]}>
      <ChevronLeft size={20} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  // keeps the phone layout readable when opened on a wide web screen
  center: { flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center' },
  content: { padding: 20, paddingBottom: 32, gap: 16 },
  footer: {
    padding: 16,
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 12,
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(43,47,54,0.08)',
  },
  pageHeader: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, paddingTop: 4 },
  subtitle: { fontSize: 15, fontFamily: font.regular, color: colors.muted },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(43,47,54,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backFloating: { borderColor: 'transparent', boxShadow: '0 6px 16px -8px rgba(43,47,54,0.35)' },
  headerTitle: { fontSize: 19, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text },
});
