import { Link, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/button';
import { Field } from '@/components/form';
import { useAuth } from '@/lib/auth';
import { isDemo } from '@/lib/supabase';
import { colors, font } from '@/theme';

export default function Login() {
  const { signIn } = useAuth();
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
      title="Hyr në Foundly"
      subtitle="Posto, kërko dhe ndiq sendet e tua. Adminët hyjnë nga i njëjti vend."
      below={
        <View style={styles.switch}>
          <Text style={styles.muted}>Nuk ke llogari?</Text>
          <Link href="/register" style={styles.link}>
            Regjistrohu
          </Link>
        </View>
      }>
      {isDemo && (
        <View style={styles.demo}>
          <Text style={styles.demoText}>Version demo: çdo email funksionon. Një email me “admin” hap panelin e adminit.</Text>
        </View>
      )}
      <Field label="Email" placeholder="emri@shembull.com" autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <Field label="Fjalëkalimi" placeholder="••••••••" secureTextEntry autoComplete="current-password" value={password} onChangeText={setPassword} onSubmitEditing={submit} />
      {error && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <Button label="Hyr" onPress={submit} loading={busy} />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  switch: { flexDirection: 'row', gap: 6, justifyContent: 'center', paddingTop: 4 },
  muted: { fontSize: 15, fontFamily: font.regular, color: colors.muted },
  link: { fontSize: 15, fontFamily: font.medium, color: colors.primary },
  error: { color: colors.lost, fontSize: 15, fontFamily: font.regular },
  demo: { backgroundColor: colors.primaryLight, borderRadius: 12, padding: 12 },
  demoText: { color: colors.primary, fontSize: 14, fontFamily: font.regular },
});
