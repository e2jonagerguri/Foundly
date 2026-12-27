import { ChevronLeft } from 'lucide-react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useLayout } from '@/hooks/use-layout';
import { colors, ink, type } from '@/theme';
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
      {footer && <View className="flex-row gap-3 pt-1">{footer}</View>}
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
    <View className="flex-row items-end gap-3 pt-1">
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={type.title} accessibilityRole="header">
          {title}
        </Text>
        {subtitle && <Text className="text-[15px] font-body text-text">{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

export function BackHeader({ title }: { title: string }) {
  return (
    <View className="flex-row items-center gap-3">
      <BackButton />
      <Text className="text-[19px] font-strong tracking-[-0.4px] text-text" accessibilityRole="header">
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
});
