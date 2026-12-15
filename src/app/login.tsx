import { Link, router, useLocalSearchParams } from 'expo-router';
import { Clock } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { Field } from '@/components/form';
import { AWAY_MINUTES, IDLE_MINUTES } from '@/components/session-guard';
import { useAuth } from '@/lib/auth';
import { isDemo } from '@/lib/supabase';
import { colors, font } from '@/theme';
import { t } from '@/lib/i18n';

export default function Login() {
  const { signIn } = useAuth();
  const { expired } = useLocalSearchParams<{ expired?: string }>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);
    const err = await signIn(email, password);
    setBusy(false);
    if (err) setError(err);
    else router.replace('/');
  }

  return (
    <AuthShell
      title={t('Hyr në Foundly')}
      subtitle={t('Posto, kërko dhe ndiq sendet e tua. Adminët hyjnë nga i njëjti vend.')}
      below={
        <View style={styles.switch}>
          <Text style={styles.muted}>{t('Nuk ke llogari?')}</Text>
          <Link href="/register" style={styles.link}>
            {t('Regjistrohu')}
          </Link>
        </View>
      }>
      {expired && (
        <View style={styles.expired} role="status">
          <Clock size={18} color={colors.primary} />
          <Text style={styles.expiredText}>{expired === 'away'
              ? t('U nxorre nga llogaria sepse ishe larg faqes më shumë se {n} minuta, për sigurinë tënde. Hyr përsëri.', { n: AWAY_MINUTES })
              : t('U nxorre nga llogaria pas {n} minutash pa aktivitet, për sigurinë tënde. Hyr përsëri.', { n: IDLE_MINUTES })}</Text>
        </View>
      )}
      {isDemo && (
        <View style={styles.demo}>
          <Text style={styles.demoText}>{t('Version demo: çdo email funksionon. Një email me “admin” hap panelin e adminit.')}</Text>
        </View>
      )}
      <Field label={t('Email')} placeholder="emri@shembull.com" autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <View style={{ gap: 4 }}>
        <Field label={t('Fjalëkalimi')} placeholder="••••••••" secureTextEntry autoComplete="current-password" value={password} onChangeText={setPassword} onSubmitEditing={submit} />
        <Link href={email.trim() ? { pathname: '/forgot-password', params: { email: email.trim() } } : '/forgot-password'} style={[styles.link, styles.forgot]}>
          {t('Harrove fjalëkalimin?')}
        </Link>
      </View>
      {error && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <Button label={t('Hyr')} onPress={submit} loading={busy} />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  expired: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 14, backgroundColor: colors.primaryLight },
  expiredText: { flex: 1, fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: colors.text },
  switch: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  muted: { fontSize: 15, fontFamily: font.regular, color: colors.text },
  link: { fontSize: 15, fontFamily: font.medium, color: colors.primary, minHeight: 44, display: 'inline-flex', alignItems: 'center' } as object,
  error: { color: colors.lost, fontSize: 15, fontFamily: font.regular },
  forgot: { alignSelf: 'flex-end', fontSize: 14 },
  demo: { borderLeftWidth: 0 },
  demoText: { color: colors.text, fontSize: 14, fontFamily: font.regular },
});
