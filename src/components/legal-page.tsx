import { router } from 'expo-router';
import { FileText, LifeBuoy, ShieldCheck } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent, type PressableStateCallbackType, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { cn } from '@/lib/cn';
import { Ground, LogoLink } from '@/components/brand';
import { BackButton } from '@/components/screen';
import { UserTopNav } from '@/components/top-nav';
import { useLayout } from '@/hooks/use-layout';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { CONTACT_EMAIL, LEGAL, LEGAL_UPDATED } from '@/lib/legal';
import { usePrefs } from '@/lib/prefs';
import { colors, font, ink } from '@/theme';

type Hover = PressableStateCallbackType & { hovered?: boolean };
type Kind = 'terms' | 'privacy';

/** Terms of use or privacy policy: readable before signing in, in the chosen language. */
export function LegalPage({ kind }: { kind: Kind }) {
  const t = useT();
  const { lang } = usePrefs();
  const { profile } = useAuth();
  const { wide, pad } = useLayout();
  const doc = LEGAL[kind][lang === 'en' ? 'en' : 'sq'];
  const scroll = useRef<ScrollViewInstance>(null);
  const [tops, setTops] = useState<Record<number, number>>({});
  const bodyTop = useRef(0);
  const colsTop = useRef(0);

  const onBlock = (i: number) => (e: LayoutChangeEvent) => {
    const y = e.nativeEvent.layout.y;
    setTops((p) => (p[i] === y ? p : { ...p, [i]: y }));
  };
  const jump = (i: number) => scroll.current?.scrollTo({ y: Math.max(0, 16 + colsTop.current + bodyTop.current + (tops[i] ?? 0) - 12), animated: true });

  const other: Kind = kind === 'terms' ? 'privacy' : 'terms';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {wide && profile ? (
        <UserTopNav />
      ) : (
        <View className="h-16 justify-center border-b border-b-ink-7 bg-bg" style={{ paddingHorizontal: pad }}>
          <LogoLink to={profile ? '/home' : 'site'} />
        </View>
      )}
      <ScrollView ref={scroll} contentContainerStyle={[styles.content, { paddingHorizontal: pad }]}>
        <View className="w-full max-w-[1080px] self-center gap-5">
          <View className="flex-row">
            <BackButton />
          </View>

          <Ground style={styles.hero}>
            <View className="w-[46px] h-[46px] rounded-[14px] items-center justify-center bg-card">{kind === 'terms' ? <FileText size={22} color={colors.primary} /> : <ShieldCheck size={22} color={colors.primary} />}</View>
            <Text className="text-[32px] leading-[38px] tracking-[-0.6px] font-strong text-text" accessibilityRole="header">
              {doc.title}
            </Text>
            <Text className="text-[13px] font-strong text-muted">{t('Përditësuar më {date}', { date: LEGAL_UPDATED[lang === 'en' ? 'en' : 'sq'] })}</Text>
            <Text className="text-[16px] leading-[24px] font-body text-text-soft max-w-[680px]">{doc.intro}</Text>
            <View className="flex-row self-start gap-1 p-1 mt-1.5 rounded-full bg-ink-6 flex-wrap" role="tablist">
              {(['terms', 'privacy'] as Kind[]).map((k) => {
                const on = k === kind;
                return (
                  <Pressable
                    key={k}
                    role="tab"
                    aria-selected={on}
                    onPress={() => !on && router.replace(`/${k}`)}
                    style={(s: Hover) => [styles.switchBtn, on && styles.switchOn, s.hovered && !on && { backgroundColor: ink(0.05) }]}>
                    <Text style={[styles.switchText, on && styles.switchTextOn]}>{k === 'terms' ? t('Kushtet e përdorimit') : t('Privatësia')}</Text>
                  </Pressable>
                );
              })}
            </View>
          </Ground>

          <View style={[styles.cols, wide && styles.colsWide]} onLayout={(e) => (colsTop.current = e.nativeEvent.layout.y)}>
            {wide && (
              <View className="w-[260px] gap-0.5 p-3 rounded-[18px] bg-card border border-ink-7" style={styles.toc} role="navigation" aria-label={t('Përmbajtja')}>
                <Text className="text-[12px] font-strong text-muted uppercase tracking-[0.6px] px-2.5 py-1.5">{t('Përmbajtja')}</Text>
                {doc.blocks.map((b, i) => (
                  <Pressable key={b.h} onPress={() => jump(i)} style={(s: Hover) => [styles.tocItem, s.hovered && { backgroundColor: ink(0.05) }]}>
                    <Text className="w-[18px] text-[12.5px] font-strong text-muted">{i + 1}</Text>
                    <Text className="flex-1 text-[14px] font-body text-text">{b.h}</Text>
                  </Pressable>
                ))}
              </View>
            )}

            <View className="flex-1 min-w-0 p-6 rounded-[20px] bg-card border border-ink-7" onLayout={(e) => (bodyTop.current = e.nativeEvent.layout.y)}>
              {doc.blocks.map((b, i) => (
                <View key={b.h} className={cn('gap-2.5 py-[18px]', i > 0 && 'border-t border-t-ink-7')} onLayout={onBlock(i)}>
                  <Text className="text-[18px] leading-[25px] font-strong text-text tracking-[-0.2px]" accessibilityRole="header">
                    <Text className="text-primary">{i + 1}. </Text>
                    {b.h}
                  </Text>
                  {b.list && (
                    <View className="gap-2">
                      {b.list.map((li) => (
                        <View key={li} className="flex-row gap-2.5 items-start">
                          <View className="w-1.5 h-1.5 rounded-[3px] bg-primary mt-[9px]" />
                          <Text className="flex-1 text-[15.5px] leading-[24px] font-body text-text-soft">{li}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                  {b.p?.map((p) => (
                    <Text key={p} className="flex-1 text-[15.5px] leading-[24px] font-body text-text-soft">
                      {p}
                    </Text>
                  ))}
                </View>
              ))}

              <View className="flex-row gap-2.5 items-center mt-2 p-3.5 rounded-[14px] bg-primary-light">
                <LifeBuoy size={18} color={colors.primary} />
                <Text className="flex-1 text-[14.5px] leading-[21px] font-strong text-text">
                  {CONTACT_EMAIL ? t('Pyetje? Na shkruaj te “Siguria dhe ndihma” në aplikacion ose në {email}.', { email: CONTACT_EMAIL }) : t('Pyetje? Na shkruaj te “Siguria dhe ndihma” në aplikacion.')}
                </Text>
              </View>
              <Pressable role="link" onPress={() => router.replace(`/${other}`)} style={(s: Hover) => [styles.next, s.hovered && { opacity: 0.75 }]}>
                <Text className="text-[14.5px] font-strong text-primary">{other === 'privacy' ? t('Lexo edhe Politikën e privatësisë →') : t('Lexo edhe Kushtet e përdorimit →')}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/** Small "Rreth nesh · Kushtet e përdorimit · Privatësia" links for page footers. */
export function LegalLinks({ center }: { center?: boolean }) {
  const t = useT();
  const link = (k: Kind | 'about', label: string) => (
    <Pressable role="link" onPress={() => router.push(`/${k}`)} style={(s: Hover) => [s.hovered && { opacity: 0.7 }]}>
      <Text className="text-[13px] font-strong text-muted underline">{label}</Text>
    </Pressable>
  );
  return (
    <View className="flex-row items-center gap-2 flex-wrap" style={center && { justifyContent: 'center' }}>
      {link('about', t('Rreth nesh'))}
      <Text className="text-[13px] text-muted">·</Text>
      {link('terms', t('Kushtet e përdorimit'))}
      <Text className="text-[13px] text-muted">·</Text>
      {link('privacy', t('Privatësia'))}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { paddingTop: 16, paddingBottom: 48 },
  hero: { padding: 28, borderRadius: 24, gap: 10 },
  switchBtn: { height: 36, paddingHorizontal: 16, borderRadius: 999, justifyContent: 'center' },
  switchOn: { backgroundColor: colors.card, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' } as object,
  switchText: { fontSize: 14, fontFamily: font.medium, color: colors.muted },
  switchTextOn: { color: colors.text },
  cols: { gap: 20 },
  colsWide: { flexDirection: 'row', alignItems: 'flex-start', gap: 28 },
  toc: { ...(Platform.OS === 'web' ? ({ position: 'sticky', top: 16 } as object) : null) },
  tocItem: { flexDirection: 'row', gap: 10, alignItems: 'center', paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10 },
  next: { marginTop: 14, alignSelf: 'flex-start' },
});
