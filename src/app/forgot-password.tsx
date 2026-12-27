import { Link, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, MailCheck } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { Field } from '@/components/form';
import { requestPasswordReset } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { isDemo } from '@/lib/supabase';
import { colors } from '@/theme';

const WAIT = 60; // Supabase sends at most one reset email a minute per address

/** "Harrova fjalëkalimin": ask for a reset link by email. */
export default function ForgotPassword() {
  const t = useT();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState(0);

  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  async function send(to: string) {
    setBusy(true);
    setError(null);
    try {
      await requestPasswordReset(to);
      setSentTo(to.trim().toLowerCase());
      setLeft(WAIT);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const back = (
    <Link href="/login" style={styles.back}>
      <ArrowLeft size={16} color={colors.primary} />
      <Text className="text-[15px] font-strong text-primary">{t('Kthehu te hyrja')}</Text>
    </Link>
  );

  if (sentTo) {
    return (
      <AuthShell title={t('Kontrollo email-in')} subtitle={t('Nëse ka llogari me këtë adresë, të dërguam një lidhje për ta ndryshuar fjalëkalimin.')} below={back}>
        <View className="items-center gap-2 p-5 rounded-[20px] bg-primary-light" role="status">
          <View className="w-14 h-14 rounded-[28px] bg-card items-center justify-center mb-1">
            <MailCheck size={26} color={colors.primary} />
          </View>
          <Text className="text-[16px] font-strong text-text">{sentTo}</Text>
          <Text className="text-[14px] leading-[20px] font-body text-text-soft text-center max-w-[360px]">{t('Hape email-in dhe kliko “Reset password” ose “Ndrysho fjalëkalimin”. Lidhja skadon pas pak kohe.')}</Text>
        </View>
        {isDemo && <Text className="text-[13px] leading-[18px] font-body text-muted">{t('Version demo: nuk dërgohet email. Hap /reset-password për të parë hapin tjetër.')}</Text>}
        <View className="gap-1">
          <Text className="text-[14px] font-strong text-text">{t('Nuk e gjen?')}</Text>
          <Text className="text-[14px] leading-[20px] font-body text-text-soft">• {t('Shiko te Spam ose Promotions.')}</Text>
          <Text className="text-[14px] leading-[20px] font-body text-text-soft">• {t('Kontrollo që email-i të jetë shkruar saktë.')}</Text>
        </View>
        {error && <Text className="text-lost text-[15px] font-body">{error}</Text>}
        <Button
          variant="secondary"
          label={left > 0 ? t('Dërgo sërish pas {n} s', { n: left }) : t('Dërgo sërish')}
          disabled={left > 0}
          loading={busy}
          onPress={() => send(sentTo)}
        />
        <Button
          variant="secondary"
          label={t('Përdor një email tjetër')}
          onPress={() => {
            setSentTo(null);
            setError(null);
          }}
        />
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t('Harrove fjalëkalimin?')} subtitle={t('Shkruaj email-in e llogarisë. Të dërgojmë një lidhje për të zgjedhur një fjalëkalim të ri.')} below={back}>
      <Field
        label={t('Email')}
        placeholder="emri@shembull.com"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        autoFocus
        value={email}
        onChangeText={setEmail}
        onSubmitEditing={() => send(email)}
      />
      {error && (
        <Text className="text-lost text-[15px] font-body" accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <Button label={t('Dërgo lidhjen')} onPress={() => send(email)} loading={busy} disabled={!email.trim()} />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start', display: 'flex' } as object,
});
