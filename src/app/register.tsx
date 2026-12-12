import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Chip, Field } from '@/components/form';
import { BackHeader, Screen } from '@/components/screen';
import { useAuth } from '@/lib/auth';
import { notify } from '@/lib/notify';
import { isDemo } from '@/lib/supabase';
import { font, CITIES, colors } from '@/theme';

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
    if (!agreed) return setError('Duhet të pajtohesh me kushtet për të vazhduar.');
    setBusy(true);
    setError(null);
    const err = await signUp({ fullName, email, password, city });
    setBusy(false);
    if (err) return setError(err);
    if (!isDemo) notify('Llogaria u krijua', 'Kontrollo email-in për ta konfirmuar llogarinë, pastaj hyr.');
    router.replace(isDemo ? '/' : '/login');
  }

  return (
    <Screen footer={<Button label="Regjistrohu" onPress={submit} loading={busy} style={{ flex: 1 }} />}>
      <BackHeader title="Krijo llogari" />
      <Text style={styles.muted}>Llogaria jote të lejon të postosh, të shkruash mesazhe dhe të marrësh njoftime kur gjendet diçka.</Text>
      <Field label="Emri dhe mbiemri" placeholder="p.sh. Arta Krasniqi" value={fullName} onChangeText={setFullName} />
      <Field label="Email" placeholder="emri@shembull.com" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <Field label="Fjalëkalimi" placeholder="Të paktën 8 shkronja" secureTextEntry value={password} onChangeText={setPassword} />
      <Text style={styles.label}>Qyteti</Text>
      <View style={styles.chips}>
        {CITIES.map((c) => (
          <Chip key={c} label={c} selected={city === c} onPress={() => setCity(c)} />
        ))}
      </View>
      <Pressable style={styles.terms} onPress={() => setAgreed((a) => !a)} accessibilityRole="checkbox" accessibilityState={{ checked: agreed }}>
        <View style={[styles.box, agreed && styles.boxOn]}>{agreed && <Check size={14} color={colors.onPrimary} />}</View>
        <Text style={styles.termsText}>Pajtohem me Kushtet e përdorimit dhe Politikën e privatësisë</Text>
      </Pressable>
      {error && <Text style={styles.error}>{error}</Text>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  muted: { fontFamily: font.regular, fontSize: 14, color: colors.muted },
  label: { fontSize: 14, fontFamily: font.medium, color: colors.text, marginBottom: -8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  terms: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  termsText: { flex: 1, fontFamily: font.regular, fontSize: 13, color: colors.text },
  error: { color: colors.lost, fontFamily: font.regular, fontSize: 14 },
});
