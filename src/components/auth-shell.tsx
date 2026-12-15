import { LegalLinks } from '@/components/legal-page';
import { ArrowRight, LogOut, MapPin, Package, ShieldCheck } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { useLayout } from '@/hooks/use-layout';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, font, ink, panel, type } from '@/theme';

import { router } from 'expo-router';

import { Avatar } from './avatar';
import { Ground, LogoLink } from './brand';
import { Button } from './button';
import { useAuth } from '@/lib/auth';
import { t } from '@/lib/i18n';

const SAMPLE = [
  { kind: 'found', title: t('Çelësat e veturës (VW)'), where: t('Lagjja Dardania · 5 orë') },
  { kind: 'lost', title: t('Portofol i zi lëkure'), where: t('Rr. Nëna Terezë · 2 orë') },
  { kind: 'lost', title: t('Qen i vogël kafe, “Luna”'), where: t('Prizren, Shadërvan · dje') },
] as const;

/**
 * Login / sign-up frame, after the landing page: the form on the page ground,
 * and the brand ground with a glimpse of the feed beside it (above it on phones).
 */
export function AuthShell({ title, subtitle, children, below, keepForm }: { title: string; subtitle: string; children: ReactNode; below?: ReactNode; keepForm?: boolean }) {
  const { wide, tablet, pad } = useLayout();
  const { profile, signOut } = useAuth();
  // Came back here (browser Back) while still signed in: offer to continue or sign out instead of the form.
  // keepForm: pages that work while signed in (setting a new password from the reset link)
  const signedIn = !keepForm && profile && !profile.is_blocked;
  const first = profile?.full_name.split(' ')[0] ?? '';

  const form = signedIn ? (
    <View style={[styles.form, wide && styles.formWide, wide && styles.formTop]}>
      <View style={styles.back}>
        <View style={styles.backAvatar}>
          <Avatar name={profile.full_name} size={84} />
          <View style={styles.onlineBadge} aria-hidden />
        </View>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text style={styles.backHello}>{t('Mirë se u ktheve')}</Text>
          <Text style={type.title} accessibilityRole="header">
            {profile.full_name}
          </Text>
        </View>
        <View style={styles.statusPill}>
          <View style={styles.onlineDot} />
          <Text style={styles.statusText}>
            I kyçur në këtë pajisje · {profile.role === 'admin' ? t('Admin') : (profile.city ?? t('Kosovë'))}
          </Text>
        </View>
        <Button label={`Vazhdo si ${first}`} icon={<ArrowRight size={18} color={colors.onPrimary} />} onPress={() => router.replace('/')} style={{ alignSelf: 'stretch', marginTop: 8 }} />
        <View style={styles.orRow} aria-hidden>
          <View style={styles.orLine} />
          <Text style={styles.orText}>ose</Text>
          <View style={styles.orLine} />
        </View>
        <Pressable role="button" onPress={() => signOut()} style={(st: PressableStateCallbackType & { hovered?: boolean }) => [styles.leave, st.hovered && { backgroundColor: colors.lostBg }]}>
          <LogOut size={18} color={colors.lost} />
          <Text style={styles.leaveText}>Nuk je {first}? Dil nga llogaria</Text>
        </Pressable>
        <Text style={styles.backNote}>{t('Në kompjuter të përbashkët, dil gjithmonë kur mbaron.')}</Text>
      </View>
    </View>
  ) : (
    <View style={[styles.form, wide && styles.formWide, wide && styles.formTop]}>
      <View style={{ gap: 6 }}>
        <Text style={type.title} accessibilityRole="header">
          {title}
        </Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
      {children}
      {below}
      <LegalLinks />
    </View>
  );

  if (wide) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.topbar, { paddingHorizontal: pad }]}>
          <LogoLink to="site" size={24} />
        </View>
        <View style={[styles.row, { paddingHorizontal: pad }]}>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.formScroll} keyboardShouldPersistTaps="handled">
            {form}
          </ScrollView>
          <Ground style={styles.side}>
            <View style={styles.sideInner}>
              <Text style={[type.display, { maxWidth: 420 }]}>{t('Humbur e gjetur, për gjithë Kosovën')}</Text>
              <Preview />
              <View style={styles.trust}>
                <ShieldCheck size={18} color={colors.primary} />
                <Text style={styles.trustText}>{t('Çdo postim e kontrollon një admin para se të dalë publik.')}</Text>
              </View>
            </View>
          </Ground>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <Ground style={styles.band}>
          <View style={[styles.bandInner, tablet && styles.sheetTablet, tablet && { paddingBottom: 56, paddingTop: 28 }]}>
            <LogoLink to="site" size={24} />
            <Text style={styles.bandLine}>{t('Humbur e gjetur, për gjithë Kosovën')}</Text>
          </View>
        </Ground>
        <View style={[styles.sheet, tablet && styles.sheetTablet]}>{form}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Preview() {
  return (
    <View style={styles.preview} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.previewBar}>
        <View style={styles.dots}>
          <View style={styles.dot} />
          <View style={styles.dot} />
          <View style={styles.dot} />
        </View>
        <Text style={styles.previewBarText}>{t('Foundly · Prishtinë')}</Text>
      </View>
      {SAMPLE.map((s) => {
        const lost = s.kind === 'lost';
        return (
          <View key={s.title} style={styles.previewRow}>
            <View style={[styles.previewIcon, { backgroundColor: lost ? colors.lostBg : colors.foundBg }]}>
              <Package size={18} color={lost ? colors.lost : colors.found} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.previewTitle}>{s.title}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <MapPin size={12} color={colors.muted} />
                <Text style={styles.previewMeta}>{s.where}</Text>
              </View>
            </View>
            <Text style={[styles.previewTag, { color: lost ? colors.lost : colors.found, backgroundColor: lost ? colors.lostBg : colors.foundBg }]}>
              {lost ? t('Humbur') : t('Gjetur')}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  back: { ...panel, alignItems: 'center', gap: 12, paddingHorizontal: 28, paddingTop: 32, paddingBottom: 24, borderRadius: 28 },
  backAvatar: { padding: 4, borderRadius: 50, borderWidth: 2, borderColor: colors.primaryLight },
  onlineBadge: { position: 'absolute', right: 6, bottom: 6, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.found, borderWidth: 3, borderColor: colors.card },
  backHello: { fontSize: 15, fontFamily: font.medium, color: colors.primary },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99, backgroundColor: colors.foundBg },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'stretch', marginVertical: 2 },
  orLine: { flex: 1, height: 1, backgroundColor: ink(0.1) },
  orText: { fontSize: 13, fontFamily: font.regular, color: colors.muted },
  leave: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, alignSelf: 'stretch', borderRadius: 999, borderWidth: 1, borderColor: 'rgba(176,74,63,0.35)' },
  leaveText: { fontSize: 15, fontFamily: font.medium, color: colors.lost },
  backNote: { fontSize: 13, fontFamily: font.regular, color: colors.muted, textAlign: 'center' },
  onlineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.found },
  statusText: { fontSize: 14, fontFamily: font.regular, color: colors.text },
  safe: { flex: 1, backgroundColor: colors.bg },
  topbar: { height: 88, justifyContent: 'center' },
  row: { flex: 1, flexDirection: 'row', paddingBottom: 16, gap: 24 },
  formScroll: { flexGrow: 1, paddingTop: 0, paddingBottom: 48 },
  form: { gap: 18, width: '100%', maxWidth: 440, alignSelf: 'center' },
  formTop: { alignSelf: 'flex-start' },
  formWide: { gap: 22 },
  subtitle: { fontSize: 16, lineHeight: 22, fontFamily: font.regular, color: colors.text },
  side: { flex: 1, borderRadius: 24 },
  sideInner: { flex: 1, padding: 48, gap: 32 },
  trust: { flexDirection: 'row', alignItems: 'center', gap: 10, maxWidth: 420 },
  trustText: { flex: 1, fontSize: 15, fontFamily: font.regular, color: colors.text },
  band: { minHeight: 190 },
  bandInner: { paddingHorizontal: 32, paddingTop: 28, paddingBottom: 56, gap: 14 },
  bandLine: { fontSize: 26, lineHeight: 30, fontFamily: font.medium, letterSpacing: -0.7, color: colors.text, maxWidth: 300 },
  sheetTablet: { width: '100%', maxWidth: 560, alignSelf: 'center', padding: 32 },
  sheet: { marginTop: -28, marginHorizontal: 12, padding: 20, paddingTop: 24, borderRadius: 24, backgroundColor: colors.bg },
  preview: { ...panel, maxWidth: 440, overflow: 'hidden', padding: 0, gap: 0 },
  previewBar: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 38, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: ink(0.08) },
  dots: { flexDirection: 'row', gap: 5 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.track },
  previewBarText: { fontSize: 13, fontFamily: font.regular, color: colors.muted },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: ink(0.06) },
  previewIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  previewTitle: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  previewMeta: { fontSize: 13, fontFamily: font.regular, color: colors.muted },
  previewTag: { fontSize: 12, fontFamily: font.medium, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99, overflow: 'hidden' },
});
