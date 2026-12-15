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
import { colors, font } from '@/theme';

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
      <Text style={styles.backText}>{t('Kthehu te hyrja')}</Text>
    </Link>
  );

  if (sentTo) {
    return (
      <AuthShell title={t('Kontrollo email-in')} subtitle={t('Nëse ka llogari me këtë adresë, të dërguam një lidhje për ta ndryshuar fjalëkalimin.')} below={back}>
        <View style={styles.sent} role="status">
          <View style={styles.sentIcon}>
            <MailCheck size={26} color={colors.primary} />
          </View>
          <Text style={styles.sentTo}>{sentTo}</Text>
          <Text style={styles.sentText}>{t('Hape email-in dhe kliko “Reset password” ose “Ndrysho fjalëkalimin”. Lidhja skadon pas pak kohe.')}</Text>
        </View>
        {isDemo && <Text style={styles.demo}>{t('Version demo: nuk dërgohet email. Hap /reset-password për të parë hapin tjetër.')}</Text>}
        <View style={styles.tips}>
          <Text style={styles.tipsTitle}>{t('Nuk e gjen?')}</Text>
          <Text style={styles.tip}>• {t('Shiko te Spam ose Promotions.')}</Text>
          <Text style={styles.tip}>• {t('Kontrollo që email-i të jetë shkruar saktë.')}</Text>
        </View>
        {error && <Text style={styles.error}>{error}</Text>}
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
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <Button label={t('Dërgo lidhjen')} onPress={() => send(email)} loading={busy} disabled={!email.trim()} />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start', display: 'flex' } as object,
  backText: { fontSize: 15, fontFamily: font.medium, color: colors.primary },
  error: { color: colors.lost, fontSize: 15, fontFamily: font.regular },
  sent: { alignItems: 'center', gap: 8, padding: 20, borderRadius: 20, backgroundColor: colors.primaryLight },
  sentIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  sentTo: { fontSize: 16, fontFamily: font.medium, color: colors.text },
  sentText: { fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: colors.textSoft, textAlign: 'center', maxWidth: 360 },
  demo: { fontSize: 13, lineHeight: 18, fontFamily: font.regular, color: colors.muted },
  tips: { gap: 4 },
  tipsTitle: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  tip: { fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: colors.textSoft },
});
