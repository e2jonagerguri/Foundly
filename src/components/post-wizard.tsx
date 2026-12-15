import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, CalendarDays, Check, ChevronDown, EyeOff, HandHeart, MapPin, SearchX } from 'lucide-react-native';
import { useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, Text, View, type PressableStateCallbackType } from 'react-native';

import { Button } from '@/components/button';
import { CategoryPicker } from '@/components/category-picker';
import { CityPicker } from '@/components/city-picker';
import { Dialog } from '@/components/dialog';
import { Chip, Field } from '@/components/form';
import { LocationPicker, type LocationPickerHandle, type PlaceValue } from '@/components/location-picker';
import { PhotoPicker } from '@/components/photo-picker';
import { Screen } from '@/components/screen';
import { nowWhen, WhenPicker, whenToDate, type WhenValue } from '@/components/when-picker';
import { useLayout } from '@/hooks/use-layout';
import { createItem } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { removePhotos, uploadPhotos, type LocalPhoto } from '@/lib/photos';
import type { Holder, ItemKind } from '@/lib/types';
import { CATEGORIES, colors, font, ink } from '@/theme';

type Hover = PressableStateCallbackType & { hovered?: boolean };
type Step = 1 | 2 | 3;
type Quick = 'today' | 'yesterday' | 'days' | 'pick';

const QUICK_OFFSET: Record<Exclude<Quick, 'pick'>, number> = { today: 0, yesterday: 1, days: 3 };

/**
 * Posting in three short steps, so it takes about half a minute:
 * 1 what (lost/found + one tap on a category), 2 where and when (city + a quick day),
 * 3 optional extras (photos, description, verification question). Only steps 1 and 2 are needed.
 */
export function PostWizard() {
  const t = useT();
  const { profile } = useAuth();
  const { wide } = useLayout();
  const params = useLocalSearchParams<{ kind?: string }>();

  const [step, setStep] = useState<Step>(1);
  const [kind, setKind] = useState<ItemKind>(params.kind === 'found' ? 'found' : 'lost');
  const [category, setCategory] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [city, setCity] = useState(profile?.city ?? 'Prishtinë');
  const [quick, setQuick] = useState<Quick>('today');
  const [when, setWhen] = useState<WhenValue>(nowWhen);
  const [showMap, setShowMap] = useState(false);
  const [place, setPlace] = useState<PlaceValue>({ text: '', point: null });
  const where = useRef<LocationPickerHandle>(null);
  const [photos, setPhotos] = useState<LocalPhoto[]>([]);
  const [description, setDescription] = useState('');
  const [question, setQuestion] = useState('');
  const [holder, setHolder] = useState<Holder>('finder');
  const [hidePersonal, setHidePersonal] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const found = kind === 'found';
  const catLabel = CATEGORIES.find((c) => c.key === category)?.label;

  function pickQuick(q: Quick) {
    setQuick(q);
    if (q !== 'pick') setWhen(q === 'today' ? nowWhen() : { dayOffset: QUICK_OFFSET[q], minutes: 12 * 60 });
  }

  function reset() {
    setStep(1);
    setCategory(null);
    setTitle('');
    pickQuick('today');
    setShowMap(false);
    setPlace({ text: '', point: null });
    setPhotos([]);
    setDescription('');
    setQuestion('');
  }

  async function publish() {
    if (!profile || !category) return;
    const name = title.trim() || t(catLabel ?? 'Tjetër');
    setError(null);
    setBusy(true);
    let paths: string[] = [];
    try {
      paths = await uploadPhotos(profile.id, photos);
      await createItem(profile.id, {
        photos: paths,
        kind,
        title: name.slice(0, 120),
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

  const titles: Record<Step, string> = {
    1: found ? t('Çfarë gjete?') : t('Çfarë humbe?'),
    2: found ? t('Ku dhe kur e gjete?') : t('Ku dhe kur e humbe?'),
    3: t('Shto detaje'),
  };
  const subs: Record<Step, string> = {
    1: t('Zgjidh llojin e sendit. Një prekje mjafton.'),
    2: t('Qyteti dhe dita mjaftojnë. Vendi i saktë është opsional.'),
    3: t('Të gjitha opsionale, por një foto dhe një pyetje verifikimi ndihmojnë shumë.'),
  };

  const footer =
    step === 1 ? (
      category ? <Button label={t('Vazhdo')} onPress={() => setStep(2)} style={wide ? { minWidth: 260 } : { flex: 1 }} /> : null
    ) : step === 2 ? (
      <View style={[styles.footerRow, wide && { justifyContent: 'flex-end' }]}>
        <Button variant="secondary" label={t('Publiko tani')} loading={busy} onPress={publish} style={wide ? { minWidth: 180 } : { flex: 1 }} />
        <Button label={t('Shto foto dhe detaje')} disabled={busy} onPress={() => setStep(3)} style={wide ? { minWidth: 220 } : { flex: 1.3 }} />
      </View>
    ) : (
      <Button label={found ? t('Publiko sendin e gjetur') : t('Publiko postimin')} loading={busy} onPress={publish} style={wide ? { minWidth: 280 } : { flex: 1 }} />
    );

  return (
    <Screen>
      <View style={styles.wrap}>
        {/* progress */}
        <View style={styles.top}>
          {step > 1 ? (
            <Pressable role="button" aria-label={t('Hapi i mëparshëm')} onPress={() => setStep((s) => (s - 1) as Step)} style={(s: Hover) => [styles.back, s.hovered && { backgroundColor: ink(0.06) }]}>
              <ArrowLeft size={18} color={colors.text} />
            </Pressable>
          ) : (
            <View style={styles.back} />
          )}
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={styles.stepText}>{t('Hapi {n} nga 3', { n: step })}</Text>
            <View style={styles.bars} aria-hidden>
              {[1, 2, 3].map((n) => (
                <View key={n} style={[styles.barSeg, n <= step && styles.barOn]} />
              ))}
            </View>
          </View>
        </View>

        <View style={{ gap: 4 }}>
          <Text style={styles.title} accessibilityRole="header">
            {titles[step]}
          </Text>
          <Text style={styles.sub}>{subs[step]}</Text>
        </View>

        {step === 1 && (
          <>
            <View style={styles.kinds} role="radiogroup">
              <KindCard on={!found} onPress={() => setKind('lost')} icon={<SearchX size={22} color={colors.lost} />} label={t('E kam humbur')} sub={t('Kërkoj një send')} tone="lost" />
              <KindCard on={found} onPress={() => setKind('found')} icon={<HandHeart size={22} color={colors.found} />} label={t('E kam gjetur')} sub={t('Dua ta kthej')} tone="found" />
            </View>
            <CategoryPicker
              value={category ?? ''}
              onChange={(c) => {
                setCategory(c);
                setStep(2); // one tap is enough: straight on to where and when
              }}
            />
          </>
        )}

        {step === 2 && (
          <>
            <CityPicker
              value={city}
              onChange={(c) => {
                if (!c) return;
                setCity(c);
                where.current?.focusCity(c);
              }}
            />
            <View style={{ gap: 10 }}>
              <Text style={styles.label}>{found ? t('Kur e gjete?') : t('Kur e humbe?')}</Text>
              <View style={styles.chips} role="radiogroup">
                <Chip label={t('Sot')} selected={quick === 'today'} onPress={() => pickQuick('today')} />
                <Chip label={t('Dje')} selected={quick === 'yesterday'} onPress={() => pickQuick('yesterday')} />
                <Chip label={t('Disa ditë më parë')} selected={quick === 'days'} onPress={() => pickQuick('days')} />
                <Chip label={t('Zgjidh datën')} selected={quick === 'pick'} onPress={() => pickQuick('pick')} />
              </View>
              {quick === 'pick' && <WhenPicker label={t('Data dhe ora')} value={when} onChange={setWhen} />}
            </View>
            {!showMap ? (
              <Pressable role="button" onPress={() => setShowMap(true)} style={(s: Hover) => [styles.optional, s.hovered && { borderColor: colors.primary }]}>
                <MapPin size={18} color={colors.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.optionalTitle}>{t('Shto vendin e saktë')}</Text>
                  <Text style={styles.optionalSub}>{t('Opsionale. Rruga ose një pikë në hartë.')}</Text>
                </View>
                <ChevronDown size={18} color={colors.muted} />
              </Pressable>
            ) : (
              <LocationPicker
                ref={where}
                label={found ? t('Ku e ke gjetur?') : t('Ku e ke humbur?')}
                placeholder={t('p.sh. Rr. Nëna Terezë, pranë parkut')}
                city={city}
                value={place}
                onChange={setPlace}
                onCity={setCity}
              />
            )}
            <Summary kind={kind} what={title.trim() || t(catLabel ?? 'Tjetër')} city={city} quick={quick} />
          </>
        )}

        {step === 3 && (
          <>
            <Field
              label={t('Emri i sendit (opsional)')}
              hint={t('Nëse e lë bosh, përdorim “{name}”.', { name: t(catLabel ?? 'Tjetër') })}
              placeholder={t('p.sh. Portofol i zi lëkure')}
              value={title}
              onChangeText={setTitle}
              maxLength={120}
            />
            <PhotoPicker
              value={photos}
              onChange={setPhotos}
              warning={found && category === 'dokumente' ? t('Para se ta fotografosh dokumentin, mbulo emrin, fotografinë e personit dhe numrat personalë.') : null}
            />
            <Field label={t('Përshkrimi')} placeholder={t('Ngjyra, marka, shenja dalluese…')} multiline value={description} onChangeText={setDescription} />
            <Field
              label={t('Pyetje verifikimi')}
              hint={found ? t('Vetëm pronari duhet ta dijë përgjigjen.') : t('Diçka që e di vetëm kush e ka sendin në dorë. Mos e shkruaj përgjigjen në përshkrim.')}
              placeholder={found ? t('p.sh. Çfarë ngjyre ka varësja?') : t('p.sh. Çfarë shkruan në pjesën e pasme?')}
              value={question}
              onChangeText={setQuestion}
            />
            {found && (
              <>
                <View style={{ gap: 8 }}>
                  <Text style={styles.label}>{t('Ku ndodhet sendi tani?')}</Text>
                  <View style={styles.chips} role="radiogroup">
                    <Chip label={t('Me mua')} selected={holder === 'finder'} onPress={() => setHolder('finder')} />
                    <Chip label={t('Te Policia')} selected={holder === 'police'} onPress={() => setHolder('police')} />
                    <Chip label={t('Te një biznes')} selected={holder === 'business'} onPress={() => setHolder('business')} />
                  </View>
                </View>
                <View style={styles.toggle}>
                  <EyeOff size={20} color={colors.text} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.label}>{t('Fshih detajet personale')}</Text>
                    <Text style={styles.optionalSub}>{t('Emri ose numri në dokument nuk shfaqen.')}</Text>
                  </View>
                  <Switch value={hidePersonal} onValueChange={setHidePersonal} trackColor={{ true: colors.primary, false: colors.track }} thumbColor={colors.card} accessibilityLabel={t('Fshih detajet personale')} />
                </View>
              </>
            )}
          </>
        )}

        {error && (
          <Text style={styles.error} accessibilityLiveRegion="polite">
            {error}
          </Text>
        )}
        {footer && <View style={[styles.actions, wide && { justifyContent: 'flex-end' }]}>{footer}</View>}
      </View>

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

function KindCard({ on, onPress, icon, label, sub, tone }: { on: boolean; onPress: () => void; icon: ReactNode; label: string; sub: string; tone: 'lost' | 'found' }) {
  const color = tone === 'lost' ? colors.lost : colors.found;
  const bg = tone === 'lost' ? colors.lostBg : colors.foundBg;
  return (
    <Pressable
      role="radio"
      aria-checked={on}
      onPress={onPress}
      style={(s: Hover) => [styles.kind, on && { borderColor: color, backgroundColor: bg }, !on && s.hovered && { borderColor: ink(0.2) }, s.pressed && { transform: [{ scale: 0.98 }] }]}>
      <View style={[styles.kindIcon, { backgroundColor: on ? colors.card : bg }]}>{icon}</View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.kindLabel}>{label}</Text>
        <Text style={styles.kindSub}>{sub}</Text>
      </View>
      <View style={[styles.radio, on && { borderColor: color, backgroundColor: color }]}>{on && <Check size={12} color={colors.card} strokeWidth={3} />}</View>
    </Pressable>
  );
}

function Summary({ kind, what, city, quick }: { kind: ItemKind; what: string; city: string; quick: Quick }) {
  const t = useT();
  const day = { today: t('sot'), yesterday: t('dje'), days: t('disa ditë më parë'), pick: t('në datën që zgjodhe') }[quick];
  return (
    <View style={styles.summary}>
      <CalendarDays size={16} color={colors.muted} />
      <Text style={styles.summaryText}>
        {kind === 'lost' ? t('Humbur: {what}, {city}, {day}.', { what, city, day }) : t('Gjetur: {what}, {city}, {day}.', { what, city, day })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', maxWidth: 680, alignSelf: 'center', gap: 20 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 12.5, fontFamily: font.medium, color: colors.muted },
  bars: { flexDirection: 'row', gap: 6 },
  barSeg: { flex: 1, height: 5, borderRadius: 3, backgroundColor: ink(0.08) },
  barOn: { backgroundColor: colors.primary },
  title: { fontSize: 26, lineHeight: 32, letterSpacing: -0.4, fontFamily: font.medium, color: colors.text },
  sub: { fontSize: 15, lineHeight: 21, fontFamily: font.regular, color: colors.muted },
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kind: { flexGrow: 1, flexBasis: 240, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1.5, borderColor: ink(0.1), backgroundColor: colors.card },
  kindIcon: { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  kindLabel: { fontSize: 16, fontFamily: font.medium, color: colors.text },
  kindSub: { fontSize: 13, fontFamily: font.regular, color: colors.muted },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: ink(0.25), alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optional: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: ink(0.18), backgroundColor: colors.card },
  optionalTitle: { fontSize: 14.5, fontFamily: font.medium, color: colors.text },
  optionalSub: { fontSize: 13, lineHeight: 18, fontFamily: font.regular, color: colors.muted },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, backgroundColor: ink(0.04) },
  summaryText: { flex: 1, fontSize: 13.5, lineHeight: 19, fontFamily: font.regular, color: colors.textSoft },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 12, backgroundColor: colors.card },
  footerRow: { flexDirection: 'row', gap: 10, flex: 1 },
  actions: { flexDirection: 'row', paddingTop: 4 },
  error: { color: colors.lost, fontFamily: font.regular, fontSize: 15 },
  sentIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.found, alignItems: 'center', justifyContent: 'center' },
});
