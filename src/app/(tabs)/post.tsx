import { router, useLocalSearchParams } from 'expo-router';
import { Check, EyeOff } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Chip, Field, FormSection, Segmented } from '@/components/form';
import { Dialog } from '@/components/dialog';
import { CategoryPicker } from '@/components/category-picker';
import { CityPicker } from '@/components/city-picker';
import { LocationPicker, type LocationPickerHandle, type PlaceValue } from '@/components/location-picker';
import { PhotoPicker } from '@/components/photo-picker';
import { PageHeader, Screen } from '@/components/screen';
import { nowWhen, WhenPicker, whenToDate, type WhenValue } from '@/components/when-picker';
import { useLayout } from '@/hooks/use-layout';
import { createItem } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { removePhotos, uploadPhotos, type LocalPhoto } from '@/lib/photos';
import type { Holder, ItemKind } from '@/lib/types';
import { colors, font } from '@/theme';
import { t } from '@/lib/i18n';

const HOLDERS: { value: Holder; label: string }[] = [
  { value: 'finder', label: t('Me mua') },
  { value: 'police', label: t('Te Policia') },
  { value: 'business', label: t('Te një biznes') },
];

export default function PostScreen() {
  const { profile } = useAuth();
  // /post?kind=found (from the website's "E kam gjetur") opens the form ready for a found item
  const params = useLocalSearchParams<{ kind?: string }>();
  const [kind, setKind] = useState<ItemKind>(params.kind === 'found' ? 'found' : 'lost');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('tjeter');
  const [city, setCity] = useState(profile?.city ?? 'Prishtinë');
  const [place, setPlace] = useState<PlaceValue>({ text: '', point: null });
  const [when, setWhen] = useState<WhenValue>(nowWhen);
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<LocalPhoto[]>([]);
  const [sent, setSent] = useState(false);
  const where = useRef<LocationPickerHandle>(null);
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
    if (title.trim().length < 2) return setError(found ? t('Shkruaj çfarë ke gjetur.') : t('Shkruaj çfarë ke humbur.'));
    if (!place.text.trim() && !place.point) return setError(found ? t('Shkruaj ku e ke gjetur.') : t('Shkruaj ku e ke humbur.'));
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
        verification_question: question.trim() || null,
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
        <Button label={found ? t('Publiko sendin e gjetur') : t('Publiko postimin')} onPress={submit} loading={busy} style={wide ? { minWidth: 280 } : { flex: 1 }} />
      }>
      <PageHeader
        title={t('Posto një send')}
        subtitle={
          found
            ? t('Faleminderit që po ndihmon. Pronari e gjen postimin sipas qytetit dhe llojit.')
            : t('Posto si pronar, ose kalo te “E kam gjetur” nëse ke gjetur diçka.')
        }
      />
      <View style={wide ? { maxWidth: 420 } : undefined}>
        <Segmented<ItemKind>
          value={kind}
          onChange={setKind}
          options={[
            { value: 'lost', label: t('E kam humbur') },
            { value: 'found', label: t('E kam gjetur') },
          ]}
        />
      </View>

      <View style={[styles.cols, wide && styles.colsWide]}>
        <View style={[styles.col, wide && styles.colWide]}>
          <FormSection title={t('Sendi')}>
            <Field
              label={found ? t('Çfarë ke gjetur?') : t('Çfarë ke humbur?')}
              placeholder={t('p.sh. Portofol, çelësa, telefon')}
              value={title}
              onChangeText={setTitle}
            />
            <CategoryPicker value={category} onChange={setCategory} />
            <PhotoPicker
              value={photos}
              onChange={setPhotos}
              warning={
                found && category === 'dokumente'
                  ? t('Para se ta fotografosh dokumentin, mbulo emrin, fotografinë e personit dhe numrat personalë.')
                  : null
              }
            />
            <Field label={t('Përshkrimi')} placeholder={t('Ngjyra, marka, shenja dalluese…')} multiline value={description} onChangeText={setDescription} />
          </FormSection>
        </View>
        <View style={[styles.col, wide && styles.colWide]}>
          <FormSection title={t('Vendi dhe koha')}>
            <CityPicker
              value={city}
              onChange={(c) => {
                if (!c) return;
                setCity(c);
                where.current?.focusCity(c);
              }}
            />
            <LocationPicker
              ref={where}
              label={found ? t('Ku e ke gjetur?') : t('Ku e ke humbur?')}
              placeholder={t('p.sh. Rr. Nëna Terezë, pranë parkut')}
              city={city}
              value={place}
              onChange={setPlace}
              onCity={setCity}
            />
            <WhenPicker label={found ? t('Kur e ke gjetur?') : t('Kur e ke humbur?')} value={when} onChange={setWhen} />
          </FormSection>

          {!found && (
            <FormSection title={t('Për gjetësin')} note={t('Kjo të mbron nga mashtrimet.')}>
              <Field
                label={t('Pyetje verifikimi')}
                hint={t('Diçka që e di vetëm kush e ka sendin në dorë. Mos e shkruaj përgjigjen në përshkrim.')}
                placeholder={t('p.sh. Çfarë shkruan në pjesën e pasme?')}
                value={question}
                onChangeText={setQuestion}
              />
            </FormSection>
          )}

          {found && (
            <FormSection title={t('Për pronarin')} note={t('Këto e mbrojnë pronarin dhe ty.')}>
              <View style={styles.group}>
                <Text style={styles.label}>{t('Ku ndodhet sendi tani?')}</Text>
                <View role="radiogroup" style={styles.chips}>
                  {HOLDERS.map((h) => (
                    <Chip key={h.value} label={h.label} selected={holder === h.value} onPress={() => setHolder(h.value)} />
                  ))}
                </View>
              </View>
              <Field
                label={t('Pyetje verifikimi')}
                hint={t('Vetëm pronari duhet ta dijë përgjigjen.')}
                placeholder={t('p.sh. Çfarë ngjyre ka varësja?')}
                value={question}
                onChangeText={setQuestion}
              />
              <View style={styles.toggle}>
                <EyeOff size={20} color={colors.text} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.label}>{t('Fshih detajet personale')}</Text>
                  <Text style={styles.help}>{t('Emri ose numri në dokument nuk shfaqen.')}</Text>
                </View>
                <Switch
                  value={hidePersonal}
                  onValueChange={setHidePersonal}
                  trackColor={{ true: colors.primary, false: colors.track }}
                  thumbColor={colors.card}
                  accessibilityLabel={t('Fshih detajet personale')}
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
          title={t('Postimi u dërgua')}
          primary={{
            label: t('Shiko postimet e mia'),
            onPress: () => {
              setSent(false);
              router.replace('/profile');
            },
          }}
          secondary={{ label: t('Posto një tjetër'), onPress: () => setSent(false) }}
          onDismiss={() => setSent(false)}>
          {t('Një admin e kontrollon dhe pastaj del publik. Do ta shohësh te profili me shenjën “Në pritje” deri atëherë.')}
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
