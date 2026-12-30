import { router } from 'expo-router';
import { BadgeCheck, Heart, Info, Lightbulb, MessageCircle, PenLine, ShieldCheck, Target } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ground, LogoLink, Mark } from '@/components/brand';
import { Button } from '@/components/button';
import { LegalLinks } from '@/components/legal-page';
import { BackButton } from '@/components/screen';
import { UserTopNav } from '@/components/top-nav';
import { useLayout } from '@/hooks/use-layout';
import { ABOUT, SHORT_DOMAIN } from '@/lib/about';
import { useAuth } from '@/lib/auth';
import { usePrefs } from '@/lib/prefs';
import { colors } from '@/theme';

const STEP_ICONS = [PenLine, ShieldCheck, MessageCircle, BadgeCheck];

/** "Rreth nesh / About": what the app is, how it works, safety, and where the names come from. */
export default function AboutScreen() {
  const { lang } = usePrefs();
  const { profile } = useAuth();
  const { wide, pad } = useLayout();
  const a = ABOUT[lang === 'en' ? 'en' : 'sq'];
  const names = SHORT_DOMAIN ? [...a.names, a.domain(SHORT_DOMAIN)] : a.names;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {wide && profile ? (
        <UserTopNav />
      ) : (
        <View className="h-16 justify-center border-b border-b-ink-7 bg-bg" style={{ paddingHorizontal: pad }}>
          <LogoLink to={profile ? '/home' : 'site'} />
        </View>
      )}
      <ScrollView contentContainerStyle={[styles.content, { paddingHorizontal: pad }]}>
        <View className="w-full max-w-[880px] self-center gap-5">
          <View className="flex-row">
            <BackButton />
          </View>

          <Ground style={styles.hero}>
            <View className="w-[46px] h-[46px] rounded-[14px] items-center justify-center bg-card">
              <Info size={22} color={colors.primary} />
            </View>
            <Text className="text-[32px] leading-[38px] tracking-[-0.6px] font-strong text-text" accessibilityRole="header">
              {a.title}
            </Text>
            <Text className="text-[16.5px] leading-[25px] font-body text-text-soft max-w-[640px]">{a.intro}</Text>
          </Ground>

          <Section icon={<Target size={18} color={colors.primary} />} title={a.missionH}>
            {a.mission.map((p) => (
              <Body key={p}>{p}</Body>
            ))}
          </Section>

          <Section icon={<Lightbulb size={18} color={colors.primary} />} title={a.howH}>
            <View style={[styles.steps, wide && styles.stepsWide]}>
              {a.steps.map((s, i) => {
                const Icon = STEP_ICONS[i];
                return (
                  <View key={s.h} className="gap-2 p-4 rounded-[16px] bg-ink-5" style={wide ? styles.stepHalf : undefined}>
                    <View className="flex-row items-center gap-2.5">
                      <View className="w-8 h-8 rounded-[10px] items-center justify-center bg-primary-light">
                        <Icon size={16} color={colors.primary} />
                      </View>
                      <Text className="text-[12.5px] font-strong text-muted">{i + 1}</Text>
                      <Text className="flex-1 text-[16px] font-strong text-text">{s.h}</Text>
                    </View>
                    <Text className="text-[14.5px] leading-[22px] font-body text-text-soft">{s.p}</Text>
                  </View>
                );
              })}
            </View>
          </Section>

          <Section icon={<ShieldCheck size={18} color={colors.primary} />} title={a.safeH}>
            <View className="gap-2">
              {a.safe.map((li) => (
                <View key={li} className="flex-row gap-2.5 items-start">
                  <View className="w-1.5 h-1.5 rounded-[3px] bg-primary mt-[9px]" />
                  <Text className="flex-1 text-[15.5px] leading-[24px] font-body text-text-soft">{li}</Text>
                </View>
              ))}
            </View>
          </Section>

          <Section icon={<Mark size={18} />} title={a.namesH}>
            <View className="gap-3">
              {names.map((n) => (
                <View key={n.word} className="gap-1.5 p-4 rounded-[16px] border border-ink-7">
                  <Text className="text-[20px] tracking-[-0.3px] font-strong text-primary">{n.word}</Text>
                  <Text className="text-[15px] leading-[23px] font-body text-text-soft">{n.p}</Text>
                </View>
              ))}
            </View>
          </Section>

          <Section icon={<Heart size={18} color={colors.primary} />} title={a.freeH}>
            <Body>{a.free}</Body>
            <View className="flex-row mt-1">
              <Button label={a.cta} onPress={() => router.push('/home')} />
            </View>
          </Section>

          <View className="items-center pt-2">
            <LegalLinks center />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <View className="gap-3 p-6 rounded-[20px] bg-card border border-ink-7">
      <View className="flex-row items-center gap-2.5">
        <View className="w-8 h-8 rounded-[10px] items-center justify-center bg-primary-light">{icon}</View>
        <Text className="text-[19px] leading-[26px] font-strong text-text tracking-[-0.2px]" accessibilityRole="header">
          {title}
        </Text>
      </View>
      {children}
    </View>
  );
}

function Body({ children }: { children: string }) {
  return <Text className="text-[15.5px] leading-[24px] font-body text-text-soft">{children}</Text>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { paddingTop: 16, paddingBottom: 48 },
  hero: { padding: 28, borderRadius: 24, gap: 10 },
  steps: { gap: 10 },
  stepsWide: { flexDirection: 'row', flexWrap: 'wrap' },
  stepHalf: { width: 'calc(50% - 5px)' as unknown as number },
});
