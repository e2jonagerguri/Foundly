import { LegalLinks } from '@/components/legal-page';
import { ArrowRight, LogOut, MapPin, Package, ShieldCheck } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { useLayout } from '@/hooks/use-layout';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, panel, type } from '@/theme';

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
export function AuthShell({ title, subtitle, children, below, keepForm }: { title: string; subtitle?: string; children: ReactNode; below?: ReactNode; keepForm?: boolean }) {
  const { wide, tablet, pad } = useLayout();
  const { profile, signOut } = useAuth();
  // Came back here (browser Back) while still signed in: offer to continue or sign out instead of the form.
  // keepForm: pages that work while signed in (setting a new password from the reset link)
  const signedIn = !keepForm && profile && !profile.is_blocked;
  const first = profile?.full_name.split(' ')[0] ?? '';

  const form = signedIn ? (
    <View style={[styles.form, wide && styles.formWide, wide && styles.formTop]}>
      <View className="items-center gap-3 px-7 pt-8 pb-6 rounded-[28px]" style={styles.back}>
        <View className="p-1 rounded-[50px] border-[2px] border-primary-light">
          <Avatar name={profile.full_name} size={84} />
          <View className="absolute right-1.5 bottom-1.5 w-5 h-5 rounded-[10px] bg-found border-[3px] border-card" aria-hidden />
        </View>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text className="text-[15px] font-strong text-primary">{t('Mirë se u ktheve')}</Text>
          <Text style={type.title} accessibilityRole="header">
            {profile.full_name}
          </Text>
        </View>
        <View className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-[99px] bg-found-bg">
          <View className="w-2 h-2 rounded-[4px] bg-found" />
          <Text className="text-[14px] font-body text-text">
            I kyçur në këtë pajisje · {profile.role === 'admin' ? t('Admin') : (profile.city ?? t('Kosovë'))}
          </Text>
        </View>
        <Button label={`Vazhdo si ${first}`} icon={<ArrowRight size={18} color={colors.onPrimary} />} onPress={() => router.replace('/')} style={{ alignSelf: 'stretch', marginTop: 8 }} />
        <View className="flex-row items-center gap-2.5 self-stretch my-0.5" aria-hidden>
          <View className="flex-1 h-px bg-ink-10" />
          <Text className="text-[13px] font-body text-muted">{t('ose')}</Text>
          <View className="flex-1 h-px bg-ink-10" />
        </View>
        <Pressable role="button" onPress={() => signOut()} style={(st: PressableStateCallbackType & { hovered?: boolean }) => [styles.leave, st.hovered && { backgroundColor: colors.lostBg }]}>
          <LogOut size={18} color={colors.lost} />
          <Text className="text-[15px] font-strong text-lost">Nuk je {first}? Dil nga llogaria</Text>
        </Pressable>
        <Text className="text-[13px] font-body text-muted text-center">{t('Në kompjuter të përbashkët, dil gjithmonë kur mbaron.')}</Text>
      </View>
    </View>
  ) : (
    <View style={[styles.form, wide && styles.formWide, wide && styles.formTop]}>
      <View style={{ gap: 6 }}>
        <Text style={type.title} accessibilityRole="header">
          {title}
        </Text>
        {!!subtitle && <Text className="text-[16px] leading-[22px] font-body text-text">{subtitle}</Text>}
      </View>
      {children}
      {below}
      <LegalLinks />
    </View>
  );

  if (wide) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View className="h-[88px] justify-center" style={{ paddingHorizontal: pad }}>
          <LogoLink to="site" size={24} />
        </View>
        <View style={[styles.row, { paddingHorizontal: pad }]}>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.formScroll} keyboardShouldPersistTaps="handled">
            {form}
          </ScrollView>
          <Ground style={styles.side}>
            <View className="flex-1 p-12 gap-8">
              <Text style={[type.display, { maxWidth: 420 }]}>{t('Humbur e gjetur, për gjithë Kosovën')}</Text>
              <Preview />
              <View className="flex-row items-center gap-2.5 max-w-[420px]">
                <ShieldCheck size={18} color={colors.primary} />
                <Text className="flex-1 text-[15px] font-body text-text">{t('Çdo postim e kontrollon një admin para se të dalë publik.')}</Text>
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
            <Text className="text-[26px] leading-[30px] font-strong tracking-[-0.7px] text-text max-w-[300px]">{t('Humbur e gjetur, për gjithë Kosovën')}</Text>
          </View>
        </Ground>
        <View style={[styles.sheet, tablet && styles.sheetTablet]}>{form}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Preview() {
  return (
    <View className="max-w-[440px] overflow-hidden p-0 gap-0" style={styles.preview} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View className="flex-row items-center gap-2.5 h-[38px] px-3.5 border-b border-b-ink-8">
        <View className="flex-row gap-[5px]">
          <View className="w-[9px] h-[9px] rounded-[5px] bg-track" />
          <View className="w-[9px] h-[9px] rounded-[5px] bg-track" />
          <View className="w-[9px] h-[9px] rounded-[5px] bg-track" />
        </View>
        <Text className="text-[13px] font-body text-muted">{t('GjejSendin · Prishtinë')}</Text>
      </View>
      {SAMPLE.map((s) => {
        const lost = s.kind === 'lost';
        return (
          <View key={s.title} className="flex-row items-center gap-3 px-3.5 py-3 border-b border-b-ink-6">
            <View className="w-9 h-9 rounded-[10px] items-center justify-center" style={{ backgroundColor: lost ? colors.lostBg : colors.foundBg }}>
              <Package size={18} color={lost ? colors.lost : colors.found} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text className="text-[14px] font-strong text-text">{s.title}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <MapPin size={12} color={colors.muted} />
                <Text className="text-[13px] font-body text-muted">{s.where}</Text>
              </View>
            </View>
            <Text className="text-[12px] font-strong px-[9px] py-[3px] rounded-[99px] overflow-hidden" style={{ color: lost ? colors.lost : colors.found, backgroundColor: lost ? colors.lostBg : colors.foundBg }}>
              {lost ? t('Humbur') : t('Gjetur')}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  back: { ...panel },
  leave: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, alignSelf: 'stretch', borderRadius: 999, borderWidth: 1, borderColor: 'rgba(176,74,63,0.35)' },
  safe: { flex: 1, backgroundColor: colors.bg },
  row: { flex: 1, flexDirection: 'row', paddingBottom: 16, gap: 24 },
  formScroll: { flexGrow: 1, paddingTop: 0, paddingBottom: 48 },
  form: { gap: 18, width: '100%', maxWidth: 440, alignSelf: 'center' },
  formTop: { alignSelf: 'flex-start' },
  formWide: { gap: 22 },
  side: { flex: 1, borderRadius: 24 },
  band: { minHeight: 190 },
  bandInner: { paddingHorizontal: 32, paddingTop: 28, paddingBottom: 56, gap: 14 },
  sheetTablet: { width: '100%', maxWidth: 560, alignSelf: 'center', padding: 32 },
  sheet: { marginTop: -28, marginHorizontal: 12, padding: 20, paddingTop: 24, borderRadius: 24, backgroundColor: colors.bg },
  preview: { ...panel },
});
