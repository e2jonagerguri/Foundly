import { ChevronLeft } from 'lucide-react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useLayout } from '@/hooks/use-layout';
import { colors, font, ink, type } from '@/theme';
import { t } from '@/lib/i18n';

/** Page wrapper: safe area, background, the page grid (one container), optional closing actions in the flow. */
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
  const { wide, pad } = useLayout();
  const content = [styles.content, { paddingHorizontal: pad }, wide && styles.contentWide];
  const body = (
    <>
      {children}
      {footer && <View style={styles.actions}>{footer}</View>}
    </>
  );
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      {scroll ? (
        <ScrollView contentContainerStyle={content} keyboardShouldPersistTaps="handled">
          {body}
        </ScrollView>
      ) : (
        <View style={[content, { flex: 1 }]}>{body}</View>
      )}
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
      accessibilityLabel={t('Kthehu')}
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
  content: { paddingTop: 20, paddingBottom: 32, gap: 16 },
  contentWide: { paddingTop: 40, paddingBottom: 64, gap: 24 },
  actions: { flexDirection: 'row', gap: 12, paddingTop: 4 },
  pageHeader: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, paddingTop: 4 },
  subtitle: { fontSize: 15, fontFamily: font.regular, color: colors.text },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: ink(0.10),
    alignItems: 'center',
    justifyContent: 'center',
  },
  backFloating: { borderColor: 'transparent', boxShadow: '0 6px 16px -8px rgba(43,47,54,0.35)' },
  headerTitle: { fontSize: 19, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text },
});
