import { router } from 'expo-router';
import { FileText, LifeBuoy, ShieldCheck } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent, type PressableStateCallbackType, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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
        <View style={[styles.bar, { paddingHorizontal: pad }]}>
          <LogoLink to={profile ? '/home' : 'site'} />
        </View>
      )}
      <ScrollView ref={scroll} contentContainerStyle={[styles.content, { paddingHorizontal: pad }]}>
        <View style={styles.inner}>
          <View style={styles.back}>
            <BackButton />
          </View>

          <Ground style={styles.hero}>
            <View style={styles.heroIcon}>{kind === 'terms' ? <FileText size={22} color={colors.primary} /> : <ShieldCheck size={22} color={colors.primary} />}</View>
            <Text style={styles.title} accessibilityRole="header">
              {doc.title}
            </Text>
            <Text style={styles.updated}>{t('Përditësuar më {date}', { date: LEGAL_UPDATED[lang === 'en' ? 'en' : 'sq'] })}</Text>
            <Text style={styles.intro}>{doc.intro}</Text>
            <View style={styles.switch} role="tablist">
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
              <View style={styles.toc} role="navigation" aria-label={t('Përmbajtja')}>
                <Text style={styles.tocHead}>{t('Përmbajtja')}</Text>
                {doc.blocks.map((b, i) => (
                  <Pressable key={b.h} onPress={() => jump(i)} style={(s: Hover) => [styles.tocItem, s.hovered && { backgroundColor: ink(0.05) }]}>
                    <Text style={styles.tocNum}>{i + 1}</Text>
                    <Text style={styles.tocText}>{b.h}</Text>
                  </Pressable>
                ))}
              </View>
            )}

            <View style={styles.body} onLayout={(e) => (bodyTop.current = e.nativeEvent.layout.y)}>
              {doc.blocks.map((b, i) => (
                <View key={b.h} style={[styles.block, i > 0 && styles.blockLine]} onLayout={onBlock(i)}>
                  <Text style={styles.h} accessibilityRole="header">
                    <Text style={styles.hNum}>{i + 1}. </Text>
                    {b.h}
                  </Text>
                  {b.list && (
                    <View style={styles.list}>
                      {b.list.map((li) => (
                        <View key={li} style={styles.li}>
                          <View style={styles.dot} />
                          <Text style={styles.p}>{li}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                  {b.p?.map((p) => (
                    <Text key={p} style={styles.p}>
                      {p}
                    </Text>
                  ))}
                </View>
              ))}

              <View style={styles.contact}>
                <LifeBuoy size={18} color={colors.primary} />
                <Text style={styles.contactText}>
                  {CONTACT_EMAIL ? t('Pyetje? Na shkruaj te “Siguria dhe ndihma” në aplikacion ose në {email}.', { email: CONTACT_EMAIL }) : t('Pyetje? Na shkruaj te “Siguria dhe ndihma” në aplikacion.')}
                </Text>
              </View>
              <Pressable role="link" onPress={() => router.replace(`/${other}`)} style={(s: Hover) => [styles.next, s.hovered && { opacity: 0.75 }]}>
                <Text style={styles.nextText}>{other === 'privacy' ? t('Lexo edhe Politikën e privatësisë →') : t('Lexo edhe Kushtet e përdorimit →')}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/** Small "Kushtet e përdorimit · Privatësia" links for page footers. */
export function LegalLinks({ center }: { center?: boolean }) {
  const t = useT();
  const link = (k: Kind, label: string) => (
    <Pressable role="link" onPress={() => router.push(`/${k}`)} style={(s: Hover) => [s.hovered && { opacity: 0.7 }]}>
      <Text style={styles.footLink}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={[styles.footLinks, center && { justifyContent: 'center' }]}>
      {link('terms', t('Kushtet e përdorimit'))}
      <Text style={styles.footDot}>·</Text>
      {link('privacy', t('Privatësia'))}
    </View>
  );
}

const styles = StyleSheet.create({
  footLinks: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  footLink: { fontSize: 13, fontFamily: font.medium, color: colors.muted, textDecorationLine: 'underline' },
  footDot: { fontSize: 13, color: colors.muted },
  safe: { flex: 1, backgroundColor: colors.bg },
  bar: { height: 64, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: ink(0.07), backgroundColor: colors.bg },
  content: { paddingTop: 16, paddingBottom: 48 },
  inner: { width: '100%', maxWidth: 1080, alignSelf: 'center', gap: 20 },
  back: { flexDirection: 'row' },
  hero: { padding: 28, borderRadius: 24, gap: 10 },
  heroIcon: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  title: { fontSize: 32, lineHeight: 38, letterSpacing: -0.6, fontFamily: font.medium, color: colors.text },
  updated: { fontSize: 13, fontFamily: font.medium, color: colors.muted },
  intro: { fontSize: 16, lineHeight: 24, fontFamily: font.regular, color: colors.textSoft, maxWidth: 680 },
  switch: { flexDirection: 'row', alignSelf: 'flex-start', gap: 4, padding: 4, marginTop: 6, borderRadius: 999, backgroundColor: ink(0.06), flexWrap: 'wrap' },
  switchBtn: { height: 36, paddingHorizontal: 16, borderRadius: 999, justifyContent: 'center' },
  switchOn: { backgroundColor: colors.card, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' } as object,
  switchText: { fontSize: 14, fontFamily: font.medium, color: colors.muted },
  switchTextOn: { color: colors.text },
  cols: { gap: 20 },
  colsWide: { flexDirection: 'row', alignItems: 'flex-start', gap: 28 },
  toc: { width: 260, gap: 2, padding: 12, borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: ink(0.07), ...(Platform.OS === 'web' ? ({ position: 'sticky', top: 16 } as object) : null) },
  tocHead: { fontSize: 12, fontFamily: font.medium, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6, paddingHorizontal: 10, paddingVertical: 6 },
  tocItem: { flexDirection: 'row', gap: 10, alignItems: 'center', paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10 },
  tocNum: { width: 18, fontSize: 12.5, fontFamily: font.medium, color: colors.muted },
  tocText: { flex: 1, fontSize: 14, fontFamily: font.regular, color: colors.text },
  body: { flex: 1, minWidth: 0, padding: 24, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: ink(0.07) },
  block: { gap: 10, paddingVertical: 18 },
  blockLine: { borderTopWidth: 1, borderTopColor: ink(0.07) },
  h: { fontSize: 18, lineHeight: 25, fontFamily: font.medium, color: colors.text, letterSpacing: -0.2 },
  hNum: { color: colors.primary },
  list: { gap: 8 },
  li: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary, marginTop: 9 },
  p: { flex: 1, fontSize: 15.5, lineHeight: 24, fontFamily: font.regular, color: colors.textSoft },
  contact: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 8, padding: 14, borderRadius: 14, backgroundColor: colors.primaryLight },
  contactText: { flex: 1, fontSize: 14.5, lineHeight: 21, fontFamily: font.medium, color: colors.text },
  next: { marginTop: 14, alignSelf: 'flex-start' },
  nextText: { fontSize: 14.5, fontFamily: font.medium, color: colors.primary },
});
