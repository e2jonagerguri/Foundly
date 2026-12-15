import { Link, router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { CityPicker } from '@/components/city-picker';
import { Field } from '@/components/form';
import { useAuth } from '@/lib/auth';
import { notify } from '@/lib/notify';
import { isDemo, supabase } from '@/lib/supabase';
import { colors, font, ink } from '@/theme';
import { t } from '@/lib/i18n';

export default function Register() {
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState<string>('Prishtinë');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!agreed) return setError(t('Duhet të pajtohesh me kushtet për të vazhduar.'));
    setBusy(true);
    setError(null);
    const err = await signUp({ fullName, email, password, city });
    setBusy(false);
    if (err) return setError(err);
    if (isDemo) return router.replace('/');
    // With "Confirm email" off in Supabase the new account is already signed in.
    const { data } = await supabase!.auth.getSession();
    if (data.session) return router.replace('/');
    notify(t('Llogaria u krijua'), t('Kontrollo email-in për ta konfirmuar llogarinë, pastaj hyr.'));
    router.replace('/login');
  }

  return (
    <AuthShell
      title={t('Krijo llogari')}
      subtitle={t('Me llogari poston sende, raporton postime dhe sheh statusin e postimeve të tua.')}
      below={
        <View style={styles.switch}>
          <Text style={styles.muted}>{t('Ke llogari?')}</Text>
          <Link href="/login" style={styles.link}>
            {t('Hyr')}
          </Link>
        </View>
      }>
      <Field label={t('Emri dhe mbiemri')} placeholder={t('p.sh. Arta Krasniqi')} autoComplete="name" value={fullName} onChangeText={setFullName} />
      <Field label={t('Email')} placeholder="emri@shembull.com" autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <Field label={t('Fjalëkalimi')} placeholder={t('Të paktën 8 shkronja')} secureTextEntry autoComplete="new-password" value={password} onChangeText={setPassword} onSubmitEditing={submit} />
      <CityPicker value={city} onChange={(c) => c && setCity(c)} />
      <View style={styles.terms}>
        <Pressable onPress={() => setAgreed((a) => !a)} accessibilityRole="checkbox" accessibilityState={{ checked: agreed }} aria-label={t('Pajtohem me Kushtet e përdorimit dhe Politikën e privatësisë')} hitSlop={8}>
          <View style={[styles.box, agreed && styles.boxOn]}>{agreed && <Check size={14} color={colors.onPrimary} />}</View>
        </Pressable>
        <Text style={styles.termsText}>
          <Text onPress={() => setAgreed((a) => !a)}>{t('Pajtohem me')} </Text>
          <Text style={styles.termsLink} onPress={() => router.push('/terms')}>
            {t('Kushtet e përdorimit')}
          </Text>
          <Text onPress={() => setAgreed((a) => !a)}> {t('dhe')} </Text>
          <Text style={styles.termsLink} onPress={() => router.push('/privacy')}>
            {t('Politikën e privatësisë')}
          </Text>
        </Text>
      </View>
      {error && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <Button label={t('Regjistrohu')} onPress={submit} loading={busy} />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  terms: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: ink(0.25), alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  termsLink: { color: colors.primary, fontFamily: font.medium, textDecorationLine: 'underline' },
  termsText: { flex: 1, fontSize: 14, fontFamily: font.regular, color: colors.text },
  error: { color: colors.lost, fontSize: 15, fontFamily: font.regular },
  switch: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  muted: { fontSize: 15, fontFamily: font.regular, color: colors.text },
  link: { fontSize: 15, fontFamily: font.medium, color: colors.primary, minHeight: 44, display: 'inline-flex', alignItems: 'center' } as object,
});
