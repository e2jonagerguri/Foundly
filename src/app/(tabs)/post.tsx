import { router } from 'expo-router';
import { Check, EyeOff } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Chip, Field, FormSection, Segmented } from '@/components/form';
import { Dialog } from '@/components/dialog';
import { LocationPicker, type PlaceValue } from '@/components/location-picker';
import { PhotoPicker } from '@/components/photo-picker';
import { PageHeader, Screen } from '@/components/screen';
import { nowWhen, WhenPicker, whenToDate, type WhenValue } from '@/components/when-picker';
import { useLayout } from '@/hooks/use-layout';
import { createItem } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { removePhotos, uploadPhotos, type LocalPhoto } from '@/lib/photos';
import type { Holder, ItemKind } from '@/lib/types';
import { font, CATEGORIES, CITIES, colors } from '@/theme';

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
  const [place, setPlace] = useState<PlaceValue>({ text: '', point: null });
  const [when, setWhen] = useState<WhenValue>(nowWhen);
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<LocalPhoto[]>([]);
  const [sent, setSent] = useState(false);
  const [holder, setHolder] = useState<Holder>('finder');
  const [question, setQuestion] = useState('');
  const [hidePersonal, setHidePersonal] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const found = kind === 'found';

  function reset() {
    setTitle('');
    setPlace({ text: '', point: null });
    setWhen(nowWhen());
    setDescription('');
    setPhotos([]);
    setQuestion('');
  }

  const { wide } = useLayout();

  async function submit() {
    if (!profile) return;
    if (title.trim().length < 2) return setError(found ? 'Shkruaj çfarë ke gjetur.' : 'Shkruaj çfarë ke humbur.');
    if (!place.text.trim() && !place.point) return setError(found ? 'Shkruaj ku e ke gjetur.' : 'Shkruaj ku e ke humbur.');
    setError(null);
    setBusy(true);
    let paths: string[] = [];
    try {
      paths = await uploadPhotos(profile.id, photos);
      await createItem(profile.id, {
        photos: paths,
        kind,
        title: title.trim(),
        category,
        city,
        location_text: place.text.trim() || null,
        lat: place.point?.lat ?? null,
        lng: place.point?.lng ?? null,
        happened_at: whenToDate(when).toISOString(),
        description: description.trim(),
        current_holder: found ? holder : null,
        verification_question: found && question.trim() ? question.trim() : null,
        hide_personal_details: found ? hidePersonal : false,
      });
      reset();
      setSent(true);
    } catch (e) {
      await removePhotos(paths).catch(() => {});
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      footer={
        <Button label={found ? 'Publiko sendin e gjetur' : 'Publiko postimin'} onPress={submit} loading={busy} style={wide ? { minWidth: 280 } : { flex: 1 }} />
      }>
      <PageHeader
        title="Posto një send"
        subtitle={
          found
            ? 'Faleminderit që po ndihmon. Pronari e gjen postimin sipas qytetit dhe llojit.'
            : 'Posto si pronar, ose kalo te “E kam gjetur” nëse ke gjetur diçka.'
        }
      />
      <View style={wide ? { maxWidth: 420 } : undefined}>
        <Segmented<ItemKind>
          value={kind}
          onChange={setKind}
          options={[
            { value: 'lost', label: 'E kam humbur' },
            { value: 'found', label: 'E kam gjetur' },
          ]}
        />
      </View>

      <View style={[styles.cols, wide && styles.colsWide]}>
        <View style={[styles.col, wide && styles.colWide]}>
          <FormSection title="Sendi">
            <Field
              label={found ? 'Çfarë ke gjetur?' : 'Çfarë ke humbur?'}
              placeholder="p.sh. Portofol, çelësa, telefon"
              value={title}
              onChangeText={setTitle}
            />
            <View style={styles.group}>
              <Text style={styles.label}>Kategoria</Text>
              <View role="radiogroup" style={styles.chips}>
                {CATEGORIES.map((c) => (
                  <Chip key={c.key} label={c.label} selected={category === c.key} onPress={() => setCategory(c.key)} />
                ))}
              </View>
            </View>
            <PhotoPicker
              value={photos}
              onChange={setPhotos}
              warning={
                found && category === 'dokumente'
                  ? 'Para se ta fotografosh dokumentin, mbulo emrin, fotografinë e personit dhe numrat personalë.'
                  : null
              }
            />
            <Field label="Përshkrimi" placeholder="Ngjyra, marka, shenja dalluese…" multiline value={description} onChangeText={setDescription} />
          </FormSection>
        </View>
        <View style={[styles.col, wide && styles.colWide]}>
          <FormSection title="Vendi dhe koha">
            <View style={styles.group}>
              <Text style={styles.label}>Qyteti</Text>
              <View role="radiogroup" style={styles.chips}>
                {CITIES.map((c) => (
                  <Chip key={c} label={c} selected={city === c} onPress={() => setCity(c)} />
                ))}
              </View>
            </View>
            <LocationPicker
              label={found ? 'Ku e ke gjetur?' : 'Ku e ke humbur?'}
              placeholder="p.sh. Rr. Nëna Terezë, pranë parkut"
              city={city}
              value={place}
              onChange={setPlace}
              onCity={setCity}
            />
            <WhenPicker label={found ? 'Kur e ke gjetur?' : 'Kur e ke humbur?'} value={when} onChange={setWhen} />
          </FormSection>

          {found && (
            <FormSection title="Për pronarin" note="Këto e mbrojnë pronarin dhe ty.">
              <View style={styles.group}>
                <Text style={styles.label}>Ku ndodhet sendi tani?</Text>
                <View role="radiogroup" style={styles.chips}>
                  {HOLDERS.map((h) => (
                    <Chip key={h.value} label={h.label} selected={holder === h.value} onPress={() => setHolder(h.value)} />
                  ))}
                </View>
              </View>
              <Field
                label="Pyetje verifikimi"
                hint="Vetëm pronari duhet ta dijë përgjigjen."
                placeholder="p.sh. Çfarë ngjyre ka varësja?"
                value={question}
                onChangeText={setQuestion}
              />
              <View style={styles.toggle}>
                <EyeOff size={20} color={colors.text} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.label}>Fshih detajet personale</Text>
                  <Text style={styles.help}>Emri ose numri në dokument nuk shfaqen.</Text>
                </View>
                <Switch
                  value={hidePersonal}
                  onValueChange={setHidePersonal}
                  trackColor={{ true: colors.primary, false: '#D9D9D4' }}
                  thumbColor={colors.card}
                  accessibilityLabel="Fshih detajet personale"
                />
              </View>
            </FormSection>
          )}
        </View>
      </View>
      {error && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      {sent && (
        <Dialog
          visual={
            <View style={styles.sentIcon}>
              <Check size={34} color={colors.onPrimary} strokeWidth={2.5} />
            </View>
          }
          title="Postimi u dërgua"
          primary={{
            label: 'Shiko postimet e mia',
            onPress: () => {
              setSent(false);
              router.replace('/profile');
            },
          }}
          secondary={{ label: 'Posto një tjetër', onPress: () => setSent(false) }}
          onDismiss={() => setSent(false)}>
          Një admin e kontrollon dhe pastaj del publik. Do ta shohësh te profili me shenjën “Në pritje” deri atëherë.
        </Dialog>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  help: { fontFamily: font.regular, fontSize: 13, color: colors.muted },
  label: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  group: { gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.bg,
  },
  sentIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.found, alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 8px #EAF5EE' } as object,
  cols: { gap: 16 },
  colsWide: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  col: { gap: 16 },
  colWide: { flex: 1 },
  error: { color: colors.lost, fontFamily: font.regular, fontSize: 15 },
});
