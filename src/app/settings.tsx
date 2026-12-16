import { LegalLinks } from '@/components/legal-page';
import { Redirect, router } from 'expo-router';
import { Check, Download, Eye, EyeOff, Globe, KeyRound, Lock, LogOut, Mail, Monitor, Moon, Palette, Sun, Trash2, TriangleAlert, UserRound, type LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type PressableStateCallbackType, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { CityPicker } from '@/components/city-picker';
import { Field } from '@/components/form';
import { BackButton } from '@/components/screen';
import { UserTopNav } from '@/components/top-nav';
import { useLayout } from '@/hooks/use-layout';
import { changeEmail, changePassword, deleteMyAccount, downloadMyData, myEmail, requestPasswordReset, updateMyProfile } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { monthYear } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { confirm, notify } from '@/lib/notify';
import { setPrefs, usePrefs, type Prefs } from '@/lib/prefs';
import { ACCENTS, colors, font, ink, panel, type AccentKey } from '@/theme';

type Hover = PressableStateCallbackType & { hovered?: boolean };
type SectionKey = 'account' | 'security' | 'appearance' | 'language' | 'danger';
const WEB = Platform.OS === 'web';
const ORDER: SectionKey[] = ['account', 'security', 'appearance', 'language', 'danger'];
const STEP = 46; // side link height 44 + gap 2

export default function SettingsScreen() {
  const t = useT();
  const { profile, ready, signOut } = useAuth();
  const prefs = usePrefs();
  const { wide, pad } = useLayout();
  const scroll = useRef<ScrollViewInstance>(null);
  const [offsets, setOffsets] = useState<Partial<Record<SectionKey, number>>>({});
  const [colY, setColY] = useState(0);
  const [active, setActive] = useState<SectionKey>('account');
  const [bar] = useState(() => new Animated.Value(0));
  // after a click in the side list, the scroll animation must not move the highlight through other sections
  const lockUntil = useRef(0);

  // The highlight in the side list glides to the section being read.
  useEffect(() => {
    Animated.spring(bar, { toValue: ORDER.indexOf(active) * STEP, useNativeDriver: !WEB, speed: 16, bounciness: 5 }).start();
  }, [active, bar]);

  const onScroll = (e: { nativeEvent: { contentOffset: { y: number }; layoutMeasurement: { height: number }; contentSize: { height: number } } }) => {
    const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
    if (Date.now() < lockUntil.current) return;
    const y = contentOffset.y;
    let cur: SectionKey = 'account';
    for (const k of ORDER) if (offsets[k] !== undefined && colY + offsets[k]! - 160 <= y) cur = k;
    // at the very bottom the last cards can't reach the top: count a section as read once its top is in the upper part of the screen
    if (y + layoutMeasurement.height >= contentSize.height - 8) {
      for (const k of ORDER) if (offsets[k] !== undefined && colY + offsets[k]! <= y + layoutMeasurement.height * 0.45) cur = k;
    }
    if (cur !== active) setActive(cur);
  };

  if (ready && !profile) return <Redirect href="/login" />;
  if (!profile) return null;

  const sections: { key: SectionKey; label: string; icon: LucideIcon }[] = [
    { key: 'account', label: t('Llogaria'), icon: UserRound },
    { key: 'security', label: t('Siguria'), icon: KeyRound },
    { key: 'appearance', label: t('Pamja'), icon: Palette },
    { key: 'language', label: t('Gjuha'), icon: Globe },
    { key: 'danger', label: t('Zona e rrezikut'), icon: TriangleAlert },
  ];
  const at = (key: SectionKey) => ({ onLayout: (e: { nativeEvent: { layout: { y: number } } }) => setOffsets((o) => ({ ...o, [key]: e.nativeEvent.layout.y })) });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {wide && <UserTopNav />}
      <ScrollView ref={scroll} onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={[styles.page, { paddingHorizontal: pad }, wide && styles.pageWide]} keyboardShouldPersistTaps="handled">
        <View style={styles.head}>
          <BackButton />
          <Text style={styles.title} accessibilityRole="header">
            {t('Cilësimet')}
          </Text>
        </View>

        <View style={wide ? styles.columns : undefined} onLayout={(e) => setColY(e.nativeEvent.layout.y)}>
          {wide && (
            <View style={styles.side} role="navigation" aria-label={t('Cilësimet')}>
              <Animated.View pointerEvents="none" style={[styles.pill, active === 'danger' && { backgroundColor: colors.lostBg }, { transform: [{ translateY: bar }] }]}>
                <View style={[styles.pillLine, active === 'danger' && { backgroundColor: colors.lost }]} />
              </Animated.View>
              {sections.map((s) => {
                const Icon = s.icon;
                const on = active === s.key;
                const tone = s.key === 'danger' ? colors.lost : on ? colors.primary : colors.text;
                return (
                  <Pressable
                    key={s.key}
                    aria-current={on ? 'location' : undefined}
                    onPress={() => {
                      setActive(s.key);
                      lockUntil.current = Date.now() + 900;
                      scroll.current?.scrollTo({ y: Math.max(0, colY + (offsets[s.key] ?? 0) - 16), animated: true });
                    }}
                    style={(st: Hover) => [styles.sideLink, !on && st.hovered && { backgroundColor: colors.hover }]}>
                    <Icon size={18} color={tone} />
                    <Text style={[styles.sideText, { color: tone }]}>{s.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          <View style={styles.main}>
            <View {...at('account')}>
              <AccountSection />
            </View>
            <View {...at('security')}>
              <SecuritySection onSignOutAll={() =>
                confirm(t('Dil nga të gjitha pajisjet?'), t('Del nga çdo telefon dhe kompjuter ku je i kyçur, edhe nga ky.'), async () => {
                  await signOut('global');
                  router.replace('/login');
                }, t('Dil kudo'))
              } />
            </View>
            <View {...at('appearance')}>
              <AppearanceSection prefs={prefs} />
            </View>
            <View {...at('language')}>
              <LanguageSection prefs={prefs} />
            </View>
            <View {...at('danger')}>
              <DangerSection
                admin={profile.role === 'admin'}
                onDelete={async () => {
                  await deleteMyAccount(profile.id);
                  await signOut();
                  notify(t('Llogaria u fshi'), undefined, 'success');
                  router.replace('/');
                }}
              />
            </View>
            <Text style={styles.foot}>
              Foundly · {profile.full_name} · {t('Anëtar/e që nga {date}', { date: monthYear(profile.created_at) })}
            </Text>
            <LegalLinks center />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function AccountSection() {
  const t = useT();
  const { profile, refreshProfile } = useAuth();
  const [name, setName] = useState(profile!.full_name);
  const [city, setCity] = useState<string | null>(profile!.city);
  const [saving, setSaving] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [editingEmail, setEditingEmail] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    myEmail().then(setEmail);
  }, []);
  const dirty = name.trim() !== profile!.full_name || city !== profile!.city;

  return (
    <Card icon={UserRound} title={t('Llogaria')}>
      <View style={styles.who}>
        <Avatar name={name || profile!.full_name} size={56} />
        <View style={{ flex: 1 }}>
          <Text style={styles.whoName}>{name || profile!.full_name}</Text>
          <Text style={styles.muted}>{t('Anëtar/e që nga {date}', { date: monthYear(profile!.created_at) })}</Text>
        </View>
      </View>
      <Field label={t('Emri dhe mbiemri')} value={name} onChangeText={setName} />
      <CityPicker label={t('Qyteti')} value={city} onChange={setCity} />
      <View style={styles.rowEnd}>
        <Button
          label={t('Ruaj ndryshimet')}
          disabled={!dirty}
          loading={saving}
          onPress={async () => {
            setSaving(true);
            try {
              await updateMyProfile(profile!.id, { full_name: name, city });
              await refreshProfile();
              notify(t('Profili u ruajt'), undefined, 'success');
            } catch (e) {
              notify(t('Veprimi dështoi'), (e as Error).message, 'error');
            } finally {
              setSaving(false);
            }
          }}
        />
      </View>

      <View style={styles.divider} />
      <View style={styles.line}>
        <View style={styles.lineIcon}>
          <Mail size={18} color={colors.text} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.lineTitle}>{t('Email')}</Text>
          <Text style={styles.muted}>{email ?? '…'}</Text>
        </View>
        {!editingEmail && <Button small variant="secondary" label={t('Ndrysho')} onPress={() => setEditingEmail(true)} />}
      </View>
      {editingEmail && (
        <View style={styles.inset}>
          {sent ? (
            <>
              <Text style={styles.lineTitle}>{t('Kontrollo email-in e ri')}</Text>
              <Text style={styles.body}>{t('Hape lidhjen që të dërguam për ta konfirmuar ndryshimin.')}</Text>
            </>
          ) : (
            <>
              <Field label={t('Email-i i ri')} value={newEmail} onChangeText={setNewEmail} keyboardType="email-address" autoCapitalize="none" placeholder="emri@shembull.com" />
              <Text style={styles.muted}>{t('Të dërgojmë një lidhje konfirmimi te adresa e re. Email-i ndryshon pasi ta hapësh.')}</Text>
              <View style={styles.rowEnd}>
                <Button small variant="secondary" label={t('Anulo')} onPress={() => setEditingEmail(false)} />
                <Button
                  small
                  label={t('Dërgo lidhjen')}
                  loading={busy}
                  onPress={async () => {
                    setBusy(true);
                    try {
                      await changeEmail(newEmail);
                      setSent(true);
                    } catch (e) {
                      notify(t('Veprimi dështoi'), (e as Error).message, 'error');
                    } finally {
                      setBusy(false);
                    }
                  }}
                />
              </View>
            </>
          )}
        </View>
      )}
    </Card>
  );
}

function SecuritySection({ onSignOutAll }: { onSignOutAll: () => void }) {
  const t = useT();
  const [exporting, setExporting] = useState(false);
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [show, setShow] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const errNext = next.length < 8 ? t('Të paktën 8 shenja.') : null;
  const errAgain = again !== next ? t('Fjalëkalimet nuk përputhen.') : null;

  return (
    <Card icon={KeyRound} title={t('Siguria')}>
      <View style={styles.line}>
        <View style={styles.lineIcon}>
          <KeyRound size={18} color={colors.text} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.lineTitle}>{t('Ndrysho fjalëkalimin')}</Text>
          <Text style={styles.muted}>{t('Të paktën 8 shenja.')}</Text>
        </View>
        {!open && <Button small variant="secondary" label={t('Ndrysho')} onPress={() => setOpen(true)} />}
      </View>
      {open && (
        <View style={styles.inset}>
          <View style={{ gap: 4 }}>
            <Field label={t('Fjalëkalimi i tanishëm')} value={current} onChangeText={setCurrent} secureTextEntry={!show} autoCapitalize="none" autoComplete="current-password" />
            <Pressable
              onPress={async () => {
                try {
                  const email = await myEmail();
                  if (!email) return;
                  await requestPasswordReset(email);
                  notify(t('Të dërguam një lidhje në email'), t('Hape lidhjen për të zgjedhur një fjalëkalim të ri.'), 'success');
                  setOpen(false);
                } catch (e) {
                  notify(t('Veprimi dështoi'), (e as Error).message, 'error');
                }
              }}
              style={(s: Hover) => [styles.forgot, s.hovered && { opacity: 0.75 }]}>
              <Text style={styles.toolText}>{t('Nuk e mban mend? Dërgo lidhje në email')}</Text>
            </Pressable>
          </View>
          <View style={{ gap: 6 }}>
            <Field label={t('Fjalëkalimi i ri')} value={next} onChangeText={setNext} secureTextEntry={!show} autoCapitalize="none" autoComplete="new-password" />
            {tried && errNext && <Text style={styles.err}>{errNext}</Text>}
          </View>
          <View style={{ gap: 6 }}>
            <Field label={t('Përsërite fjalëkalimin e ri')} value={again} onChangeText={setAgain} secureTextEntry={!show} autoCapitalize="none" autoComplete="new-password" />
            {tried && errAgain && <Text style={styles.err}>{errAgain}</Text>}
          </View>
          <View style={styles.rowBetween}>
            <Pressable onPress={() => setShow((v) => !v)} style={(s: Hover) => [styles.tool, s.hovered && { backgroundColor: colors.primaryLight }]}>
              {show ? <EyeOff size={16} color={colors.primary} /> : <Eye size={16} color={colors.primary} />}
              <Text style={styles.toolText}>{show ? t('Fshihi') : t('Shfaqi')}</Text>
            </Pressable>
            <View style={styles.rowEnd}>
              <Button small variant="secondary" label={t('Anulo')} onPress={() => setOpen(false)} />
              <Button
                small
                label={t('Ruaj')}
                loading={busy}
                onPress={async () => {
                  setTried(true);
                  if (errNext || errAgain || !current) return;
                  setBusy(true);
                  try {
                    await changePassword(current, next);
                    notify(t('Fjalëkalimi u ndryshua'), undefined, 'success');
                    setOpen(false);
                    setCurrent('');
                    setNext('');
                    setAgain('');
                    setTried(false);
                  } catch (e) {
                    notify(t('Veprimi dështoi'), (e as Error).message, 'error');
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </View>
          </View>
        </View>
      )}
      <View style={styles.divider} />
      <View style={styles.line}>
        <View style={styles.lineIcon}>
          <LogOut size={18} color={colors.text} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.lineTitle}>{t('Dil nga të gjitha pajisjet')}</Text>
          <Text style={styles.muted}>{t('Del nga çdo telefon dhe kompjuter ku je i kyçur, edhe nga ky.')}</Text>
        </View>
        <Button small variant="secondary" label={t('Dil kudo')} onPress={onSignOutAll} />
      </View>
      <View style={styles.divider} />
      <View style={styles.line}>
        <View style={styles.lineIcon}>
          <Download size={18} color={colors.text} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.lineTitle}>{t('Shkarko të dhënat e mia')}</Text>
          <Text style={styles.muted}>{t('Një skedar me gjithçka që Foundly ruan për ty: llogarinë, postimet, bisedat dhe kërkesat.')}</Text>
        </View>
        <Button
          small
          variant="secondary"
          label={t('Shkarko')}
          loading={exporting}
          onPress={async () => {
            setExporting(true);
            try {
              await downloadMyData();
              notify(t('Skedari u shkarkua'), undefined, 'success');
            } catch (e) {
              notify(t('Veprimi dështoi'), (e as Error).message, 'error');
            } finally {
              setExporting(false);
            }
          }}
        />
      </View>
    </Card>
  );
}

function AppearanceSection({ prefs: p }: { prefs: Prefs }) {
  const t = useT();
  const themes: { key: Prefs['theme']; label: string; icon: LucideIcon; preview: 'light' | 'dark' | 'split' }[] = [
    { key: 'light', label: t('E çelët'), icon: Sun, preview: 'light' },
    { key: 'dark', label: t('E errët'), icon: Moon, preview: 'dark' },
    { key: 'system', label: t('Si pajisja'), icon: Monitor, preview: 'split' },
  ];
  return (
    <Card icon={Palette} title={t('Pamja')} note={t('Ruhet në këtë pajisje')}>
      <Text style={styles.label}>{t('Tema')}</Text>
      <View style={styles.choices} role="radiogroup" aria-label={t('Tema')}>
        {themes.map((th) => {
          const on = p.theme === th.key;
          const Icon = th.icon;
          return (
            <Pressable key={th.key} role="radio" aria-checked={on} onPress={() => setPrefs({ theme: th.key })} style={(s: Hover) => [styles.choice, on && styles.choiceOn, !on && s.hovered && styles.choiceHover]}>
              <Preview kind={th.preview} accent={p.accent} />
              <View style={styles.choiceLabel}>
                <Icon size={16} color={on ? colors.primary : colors.text} />
                <Text style={[styles.choiceText, on && { color: colors.primary }]}>{th.label}</Text>
                {on && <Check size={16} color={colors.primary} style={{ marginLeft: 'auto' }} />}
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={{ gap: 4, marginTop: 4 }}>
        <Text style={styles.label}>{t('Ngjyra kryesore')}</Text>
        <Text style={styles.muted}>{t('Ngjyra e butonave, lidhjeve dhe zgjedhjeve.')}</Text>
      </View>
      <View style={styles.swatches} role="radiogroup" aria-label={t('Ngjyra kryesore')}>
        {(Object.keys(ACCENTS) as AccentKey[]).map((k) => {
          const on = p.accent === k;
          return (
            <Pressable key={k} role="radio" aria-checked={on} aria-label={t(ACCENTS[k].label)} onPress={() => setPrefs({ accent: k })} style={(s: Hover) => [styles.swatchWrap, on && styles.swatchOn, s.hovered && !on && { borderColor: ink(0.2) }]}>
              <View style={[styles.swatch, { backgroundColor: ACCENTS[k].light.primary }]}>{on && <Check size={18} color="#FFFFFF" />}</View>
              <Text style={[styles.swatchText, on && { color: colors.text }]}>{t(ACCENTS[k].label)}</Text>
            </Pressable>
          );
        })}
      </View>
      {!WEB && <Text style={styles.notice}>{t('Tema e errët dhe ngjyrat vlejnë tani në web. Në aplikacionin e telefonit vijnë së shpejti.')}</Text>}
    </Card>
  );
}

function LanguageSection({ prefs: p }: { prefs: Prefs }) {
  const t = useT();
  const langs: { key: Prefs['lang']; label: string; native: string; flag: string }[] = [
    { key: 'sq', label: t('Shqip'), native: t('Gjuha e Foundly-t'), flag: 'SQ' },
    { key: 'en', label: t('English'), native: t('Beta'), flag: 'EN' },
  ];
  return (
    <Card icon={Globe} title={t('Gjuha')} note={t('Ruhet në këtë pajisje')}>
      <View style={styles.choices} role="radiogroup" aria-label={t('Gjuha')}>
        {langs.map((l) => {
          const on = p.lang === l.key;
          return (
            <Pressable key={l.key} role="radio" aria-checked={on} onPress={() => {
                  if (l.key === p.lang) return;
                  setPrefs({ lang: l.key });
                  // web: reload so every page, also those already open in the background, switches language
                  if (WEB) window.location.reload();
                }} style={(s: Hover) => [styles.choice, styles.langChoice, on && styles.choiceOn, !on && s.hovered && styles.choiceHover]}>
              <View style={[styles.flag, on && { backgroundColor: colors.primary }]}>
                <Text style={[styles.flagText, on && { color: colors.onPrimary }]}>{l.flag}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.choiceText, on && { color: colors.primary }]}>{l.label}</Text>
                <Text style={styles.muted}>{l.native}</Text>
              </View>
              {on && <Check size={18} color={colors.primary} />}
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

function DangerSection({ admin, onDelete }: { admin: boolean; onDelete: () => Promise<void> }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Card icon={TriangleAlert} title={t('Zona e rrezikut')} note={t('Veprime që nuk kthehen mbrapsht')}>
      <View style={styles.dangerRow}>
        <View style={styles.dangerEdge} />
        <View style={{ flex: 1, gap: 3, minWidth: 200 }}>
          <Text style={styles.lineTitle}>{t('Fshi llogarinë')}</Text>
          <Text style={styles.muted}>
            {admin ? t('Llogaritë e adminëve nuk fshihen. Një admin tjetër duhet të të heqë më parë rolin e adminit.') : t('Fshihen llogaria, postimet, fotot dhe bisedat e tua.')}
          </Text>
        </View>
        {admin ? (
          <View style={styles.lockPill}>
            <Lock size={13} color={colors.muted} />
            <Text style={styles.lockPillText}>{t('E mbyllur për adminët')}</Text>
          </View>
        ) : (
          !open && <Button small variant="dangerOutline" icon={<Trash2 size={15} color={colors.lost} />} label={t('Fshi llogarinë')} onPress={() => setOpen(true)} />
        )}
      </View>
      {open && (
        <View style={[styles.inset, { backgroundColor: colors.lostBg }]}>
          <Text style={styles.lineTitle}>{t('Fshi llogarinë tënde?')}</Text>
          <Text style={styles.body}>{t('Shkruaj FSHI për ta konfirmuar.')}</Text>
          <TextInput
            value={word}
            onChangeText={setWord}
            autoCapitalize="characters"
            placeholder="FSHI"
            placeholderTextColor={colors.muted}
            aria-label={t('Shkruaj FSHI për ta konfirmuar.')}
            style={styles.confirmInput}
          />
          <View style={styles.rowEnd}>
            <Button small variant="secondary" label={t('Anulo')} onPress={() => { setOpen(false); setWord(''); }} />
            <Button
              small
              variant="danger"
              label={t('Fshi përgjithmonë')}
              disabled={word.trim().toUpperCase() !== 'FSHI'}
              loading={busy}
              onPress={async () => {
                setBusy(true);
                try {
                  await onDelete();
                } catch (e) {
                  notify(t('Veprimi dështoi'), (e as Error).message, 'error');
                  setBusy(false);
                }
              }}
            />
          </View>
        </View>
      )}
    </Card>
  );
}

function Card({ icon: Icon, title, note, danger, children }: { icon: LucideIcon; title: string; note?: string; danger?: boolean; children: ReactNode }) {
  return (
    <View style={[styles.card, danger && { borderColor: ink(0.08) }]}>
      <View style={styles.cardHead}>
        <View style={[styles.cardIcon, danger && { backgroundColor: colors.lostBg }]}>
          <Icon size={18} color={danger ? colors.lost : colors.primary} />
        </View>
        <Text style={[styles.cardTitle, danger && { color: colors.lost }]} accessibilityRole="header">
          {title}
        </Text>
        {!!note && <Text style={styles.note}>{note}</Text>}
      </View>
      <View style={styles.cardBody}>{children}</View>
    </View>
  );
}

/** A tiny drawing of the app in each theme, so the choice is seen rather than read. */
function Preview({ kind, accent }: { kind: 'light' | 'dark' | 'split'; accent: AccentKey }) {
  const pane = (dark: boolean) => (
    <View style={[styles.pv, { backgroundColor: dark ? '#131518' : '#F7F7F5' }]}>
      <View style={[styles.pvBar, { backgroundColor: dark ? '#1C1F24' : '#FFFFFF' }]} />
      <View style={[styles.pvCard, { backgroundColor: dark ? '#1C1F24' : '#FFFFFF', borderColor: dark ? '#2C3037' : '#E8E8E4' }]}>
        <View style={[styles.pvLine, { backgroundColor: dark ? '#3A3F47' : '#E2E2DE', width: '70%' }]} />
        <View style={[styles.pvLine, { backgroundColor: dark ? '#3A3F47' : '#E2E2DE', width: '45%' }]} />
        <View style={[styles.pvBtn, { backgroundColor: ACCENTS[accent][dark ? 'dark' : 'light'].primary }]} />
      </View>
    </View>
  );
  if (kind === 'split') {
    return (
      <View style={[styles.preview, { flexDirection: 'row' }]}>
        <View style={{ flex: 1, overflow: 'hidden' }}>{pane(false)}</View>
        <View style={{ flex: 1, overflow: 'hidden' }}>{pane(true)}</View>
      </View>
    );
  }
  return <View style={styles.preview}>{pane(kind === 'dark')}</View>;
}

const styles = StyleSheet.create({
  dangerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
    paddingVertical: 14,
    paddingLeft: 18,
    paddingRight: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: ink(0.08),
    backgroundColor: colors.bg,
    overflow: 'hidden',
  },
  dangerEdge: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: colors.lost },
  lockPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, height: 30, borderRadius: 999, backgroundColor: ink(0.06) },
  lockPillText: { fontSize: 12.5, fontFamily: font.medium, color: colors.muted },
  safe: { flex: 1, backgroundColor: colors.bg },
  page: { paddingTop: 16, paddingBottom: 48, gap: 20 },
  pageWide: { paddingTop: 32, paddingBottom: 72, gap: 28 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { fontSize: 28, lineHeight: 32, fontFamily: font.medium, letterSpacing: -0.8, color: colors.text },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 32 },
  side: { width: 220, gap: 2, ...(Platform.OS === 'web' ? ({ position: 'sticky', top: 96 } as object) : null) },
  pill: { position: 'absolute', left: 0, right: 0, top: 0, height: 44, borderRadius: 12, backgroundColor: colors.primaryLight, overflow: 'hidden' },
  pillLine: { position: 'absolute', left: 0, top: 10, bottom: 10, width: 3, borderRadius: 2, backgroundColor: colors.primary },
  sideLink: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingHorizontal: 12, borderRadius: 12 },
  sideText: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  main: { flex: 1, gap: 20, maxWidth: 760, minWidth: 0 },
  card: { ...panel, borderRadius: 20, overflow: 'hidden' },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 4 },
  cardIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 18, fontFamily: font.medium, letterSpacing: -0.3, color: colors.text },
  note: { marginLeft: 'auto', fontSize: 12, fontFamily: font.regular, color: colors.muted },
  cardBody: { padding: 20, gap: 16 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  whoName: { fontSize: 18, fontFamily: font.medium, letterSpacing: -0.3, color: colors.text },
  label: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  muted: { fontSize: 13, lineHeight: 18, fontFamily: font.regular, color: colors.muted },
  body: { fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: colors.text },
  err: { fontSize: 13, fontFamily: font.regular, color: colors.lost },
  rowEnd: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  divider: { height: 1, backgroundColor: ink(0.07), marginHorizontal: -20 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap' },
  lineIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.hover, alignItems: 'center', justifyContent: 'center' },
  lineTitle: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  inset: { gap: 14, padding: 16, borderRadius: 16, backgroundColor: colors.surfaceHover, borderWidth: 1, borderColor: ink(0.06) },
  tool: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 10, borderRadius: 99 },
  toolText: { fontSize: 13, fontFamily: font.medium, color: colors.primary },
  forgot: { alignSelf: 'flex-end', minHeight: 32, justifyContent: 'center' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  choice: { flexGrow: 1, flexBasis: 160, borderRadius: 16, borderWidth: 1.5, borderColor: ink(0.1), backgroundColor: colors.card, overflow: 'hidden' },
  choiceOn: { borderColor: colors.primary, boxShadow: `0 0 0 3px var(--fx-tint-15, rgba(40,112,106,0.15))` } as object,
  choiceHover: { borderColor: ink(0.22) },
  choiceLabel: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10 },
  choiceText: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  langChoice: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  flag: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.hover, alignItems: 'center', justifyContent: 'center' },
  flagText: { fontSize: 13, fontFamily: font.medium, letterSpacing: 0.4, color: colors.text },
  preview: { height: 86, borderBottomWidth: 1, borderBottomColor: ink(0.08), overflow: 'hidden' },
  pv: { flex: 1, padding: 10, gap: 7 },
  pvBar: { height: 8, borderRadius: 4, width: '100%' },
  pvCard: { flex: 1, borderRadius: 8, borderWidth: 1, padding: 7, gap: 5 },
  pvLine: { height: 5, borderRadius: 3 },
  pvBtn: { marginTop: 'auto', width: 34, height: 9, borderRadius: 5 },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatchWrap: { alignItems: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 8, minWidth: 92, borderRadius: 16, borderWidth: 1.5, borderColor: 'transparent' },
  swatchOn: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  swatch: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.08)' } as object,
  swatchText: { fontSize: 13, fontFamily: font.medium, color: colors.muted },
  notice: { fontSize: 13, lineHeight: 18, fontFamily: font.regular, color: colors.text, padding: 12, borderRadius: 12, backgroundColor: colors.sunken },
  confirmInput: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ink(0.14),
    backgroundColor: colors.card,
    fontSize: 16,
    fontFamily: font.medium,
    letterSpacing: 2,
    color: colors.text,
    maxWidth: 220,
  },
  foot: { fontSize: 13, fontFamily: font.regular, color: colors.muted, textAlign: 'center', paddingTop: 8 },
});
