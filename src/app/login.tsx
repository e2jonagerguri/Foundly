import { Link, router } from 'expo-router';
import { MapPin } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Field } from '@/components/form';
import { Screen } from '@/components/screen';
import { useAuth } from '@/lib/auth';
import { isDemo } from '@/lib/supabase';
import { font, colors, radius } from '@/theme';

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
    <Screen
      footer={
        <View style={styles.footerRow}>
          <Text style={styles.muted}>Nuk ke llogari? </Text>
          <Link href="/register" style={styles.link}>
            Regjistrohu
          </Link>
        </View>
      }>
      {isDemo && (
        <View style={styles.demo}>
          <Text style={styles.demoText}>
            Version demo: çdo email funksionon. Shkruaj një email me “admin” për të hapur panelin e adminit.
          </Text>
        </View>
      )}
      <View style={styles.logo}>
        <View style={styles.mark}>
          <MapPin size={30} color={colors.primary} />
        </View>
        <Text style={styles.brand}>Foundly</Text>
        <Text style={[styles.muted, { textAlign: 'center' }]}>Gjej atë që ke humbur. Kthe atë që ke gjetur.</Text>
      </View>
      <Field label="Email" placeholder="emri@shembull.com" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <Field label="Fjalëkalimi" placeholder="••••••••" secureTextEntry value={password} onChangeText={setPassword} onSubmitEditing={submit} />
      {error && <Text style={styles.error}>{error}</Text>}
      <Button label="Hyr" onPress={submit} loading={busy} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: { alignItems: 'center', gap: 10, paddingTop: 24, paddingBottom: 12 },
  mark: { width: 64, height: 64, borderRadius: 20, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  brand: { fontSize: 30, fontFamily: font.medium, letterSpacing: -0.4, color: colors.primary },
  muted: { fontFamily: font.regular, fontSize: 14, color: colors.muted },
  link: { fontSize: 14, fontFamily: font.medium, color: colors.primary },
  footerRow: { flex: 1, flexDirection: 'row', justifyContent: 'center' },
  error: { color: colors.lost, fontFamily: font.regular, fontSize: 14 },
  demo: { backgroundColor: colors.primaryLight, borderRadius: radius.md, padding: 12 },
  demoText: { color: colors.primary, fontFamily: font.regular, fontSize: 13 },
});
