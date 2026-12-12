import { router } from 'expo-router';
import { EyeOff } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Chip, Field, Segmented } from '@/components/form';
import { Screen } from '@/components/screen';
import { createItem } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { notify } from '@/lib/notify';
import type { Holder, ItemKind } from '@/lib/types';
import { font, CATEGORIES, CITIES, colors, radius } from '@/theme';

const HOLDERS: { value: Holder; label: string }[] = [
  { value: 'finder', label: 'Me mua' },
  { value: 'police', label: 'Te Policia' },
  { value: 'business', label: 'Te një biznes' },
];

export default function PostScreen() {
  const { profile } = useAuth();
  const [kind, setKind] = useState<ItemKind>('lost');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('tjeter');
  const [city, setCity] = useState(profile?.city ?? 'Prishtinë');
  const [place, setPlace] = useState('');
  const [when, setWhen] = useState('');
  const [description, setDescription] = useState('');
  const [holder, setHolder] = useState<Holder>('finder');
  const [question, setQuestion] = useState('');
  const [hidePersonal, setHidePersonal] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const found = kind === 'found';

  function reset() {
    setTitle(''); setPlace(''); setWhen(''); setDescription(''); setQuestion('');
  }

  async function submit() {
    if (!profile) return;
    if (title.trim().length < 2) return setError(found ? 'Shkruaj çfarë ke gjetur.' : 'Shkruaj çfarë ke humbur.');
    if (!place.trim()) return setError(found ? 'Shkruaj ku e ke gjetur.' : 'Shkruaj ku e ke humbur.');
    setError(null);
    setBusy(true);
    try {
      await createItem(profile.id, {
        kind,
        title: title.trim(),
        category,
        city,
        location_text: place.trim(),
        // free-text time is kept in the description for now; a date picker comes later
        happened_at: null,
        description: [description.trim(), when.trim() && `Kur: ${when.trim()}`].filter(Boolean).join('\n'),
        current_holder: found ? holder : null,
        verification_question: found && question.trim() ? question.trim() : null,
        hide_personal_details: found ? hidePersonal : false,
      });
      reset();
      notify('Faleminderit!', 'Postimi u dërgua dhe do të shfaqet pasi ta miratojë ekipi i Foundly.');
      router.replace('/profile');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen footer={<Button label={found ? 'Publiko sendin e gjetur' : 'Publiko postimin'} onPress={submit} loading={busy} style={{ flex: 1 }} />}>
      <Text style={styles.title}>Posto një send</Text>
      <Segmented<ItemKind>
        value={kind}
        onChange={setKind}
        options={[
          { value: 'lost', label: 'E kam humbur' },
          { value: 'found', label: 'E kam gjetur' },
        ]}
      />
      <Text style={styles.help}>
        {found
          ? 'Faleminderit që po ndihmon! Pronari do të njoftohet nëse përputhet me një postim.'
          : 'Posto si pronari që e ka humbur, ose kalo te “E kam gjetur” nëse ke gjetur diçka.'}
      </Text>

      <Field label={found ? 'Çfarë ke gjetur?' : 'Çfarë ke humbur?'} placeholder="p.sh. Portofol, çelësa, telefon" value={title} onChangeText={setTitle} />

      <Text style={styles.label}>Kategoria</Text>
      <View style={styles.chips}>
        {CATEGORIES.map((c) => (
          <Chip key={c.key} label={c.label} selected={category === c.key} onPress={() => setCategory(c.key)} />
        ))}
      </View>

      <Text style={styles.label}>Qyteti</Text>
      <View style={styles.chips}>
        {CITIES.map((c) => (
          <Chip key={c} label={c} selected={city === c} onPress={() => setCity(c)} />
        ))}
      </View>
      <Field label={found ? 'Ku e ke gjetur?' : 'Ku e ke humbur?'} placeholder="p.sh. Rr. Nëna Terezë, pranë parkut" value={place} onChangeText={setPlace} />
      <Field label="Kur?" placeholder="p.sh. Sot rreth orës 14:00" value={when} onChangeText={setWhen} />
      <Field label="Përshkrimi" placeholder="Ngjyra, marka, shenja dalluese…" multiline value={description} onChangeText={setDescription} />

      {found && (
        <>
          <Text style={styles.label}>Ku ndodhet sendi tani?</Text>
          <View style={styles.chips}>
            {HOLDERS.map((h) => (
              <Chip key={h.value} label={h.label} selected={holder === h.value} onPress={() => setHolder(h.value)} />
            ))}
          </View>
          <Field
            label="Pyetje verifikimi për pronarin"
            placeholder="p.sh. Çfarë ngjyre ka varësja?"
            value={question}
            onChangeText={setQuestion}
          />
          <View style={styles.toggle}>
            <EyeOff size={20} color={colors.muted} />
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Fshih detajet personale</Text>
              <Text style={styles.help}>p.sh. emri ose numri në dokument</Text>
            </View>
            <Switch
              value={hidePersonal}
              onValueChange={setHidePersonal}
              trackColor={{ true: colors.primary, false: colors.border }}
              thumbColor={colors.card}
            />
          </View>
        </>
      )}
      {error && <Text style={styles.error}>{error}</Text>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text },
  help: { fontFamily: font.regular, fontSize: 13, color: colors.muted },
  label: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: -6 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  error: { color: colors.lost, fontFamily: font.regular, fontSize: 14 },
});
