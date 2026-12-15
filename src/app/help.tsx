import { Redirect, router } from 'expo-router';
import {
  Ambulance,
  BadgeCheck,
  Check,
  ChevronDown,
  CircleAlert,
  Clock,
  Flag,
  KeyRound,
  LifeBuoy,
  ListChecks,
  MessageSquare,
  Phone,
  RotateCcw,
  Send,
  ShieldCheck,
  Siren,
  type LucideIcon,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type PressableStateCallbackType } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ground } from '@/components/brand';
import { LegalLinks } from '@/components/legal-page';
import { Button } from '@/components/button';
import { Chip } from '@/components/form';
import { BackButton } from '@/components/screen';
import { UserTopNav } from '@/components/top-nav';
import { useConversations } from '@/hooks/use-conversations';
import { useLayout } from '@/hooks/use-layout';
import { useQuery } from '@/hooks/use-query';
import { myItems, mySupportRequests, sendSupportRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { timeAgo } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { notify } from '@/lib/notify';
import type { SupportRequest, SupportTopic } from '@/lib/types';
import { colors, font, ink, panel } from '@/theme';

type Hover = PressableStateCallbackType & { hovered?: boolean };

const CHECKS = [
  { key: 'question', text: 'E bëra pyetjen e verifikimit dhe përgjigjja ishte e saktë', icon: KeyRound },
  { key: 'public', text: 'Takohemi në një vend publik, gjatë ditës', icon: ShieldCheck },
  { key: 'money', text: 'Nuk kam dërguar dhe nuk do të dërgoj para', icon: CircleAlert },
  { key: 'told', text: 'I tregova dikujt ku po shkoj dhe kur', icon: MessageSquare },
  { key: 'chat', text: 'Bisedën e mbaj brenda Foundly, jo në numër privat', icon: Phone },
] as const;

const TOPICS: { key: SupportTopic; label: string }[] = [
  { key: 'money', label: 'Dikush kërkon para' },
  { key: 'post', label: 'Problem me një postim' },
  { key: 'account', label: 'Llogaria ime' },
  { key: 'other', label: 'Tjetër' },
];

const FAQ = [
  { q: 'Pse postimi im nuk shfaqet ende?', a: 'Një admin e lexon çdo postim para se të dalë publik, zakonisht brenda pak orësh. Deri atëherë e sheh vetëm ti, te profili, si “Në pritje”.' },
  { q: 'Dikush më kërkon para. Çfarë bëj?', a: 'Mos paguaj. Hape postimin dhe shtyp “Raporto postimin”, ose na shkruaj këtu me temën “Dikush kërkon para”. Admini e shqyrton dhe mund ta bllokojë llogarinë.' },
  { q: 'Si e di që personi është pronari i vërtetë?', a: 'Bëji pyetjen e verifikimit, një detaj që e di vetëm pronari (ngjyra e varëses, çfarë ka brenda). Mos ia jep sendin pa përgjigjen e saktë.' },
  { q: 'Gjeta një dokument. Ku ta dorëzoj?', a: 'Mund ta dorëzosh në stacionin më të afërt të Policisë dhe ta shënosh te postimi “Te Policia”. Ndize “Fshih detajet personale” që emri dhe numri të mos duken.' },
  { q: 'Si e shënoj që sendi u kthye?', a: 'Hape postimin tënd dhe shtyp “U kthye te pronari”. Postimi shfaqet si i zgjidhur dhe del te “U kthyen” në profil.' },
  { q: 'Si e ndryshoj fjalëkalimin ose e fshij llogarinë?', a: 'Te Cilësimet: “Siguria” për fjalëkalimin dhe “Zona e rrezikut” për fshirjen e llogarisë.' },
];

const CHECK_KEY = (id: string) => `foundly.meetCheck.${id}`;
function loadChecks(id: string): string[] {
  try {
    return Platform.OS === 'web' ? (JSON.parse(window.localStorage.getItem(CHECK_KEY(id)) ?? '[]') as string[]) : [];
  } catch {
    return [];
  }
}
function saveChecks(id: string, v: string[]) {
  try {
    if (Platform.OS === 'web') window.localStorage.setItem(CHECK_KEY(id), JSON.stringify(v));
  } catch {
    /* private mode */
  }
}

export default function HelpScreen() {
  const t = useT();
  const { profile, ready } = useAuth();
  const { wide, tablet, pad } = useLayout();
  const { unread } = useConversations();
  const mine = useQuery(`mine|${profile?.id}`, () => (profile ? myItems(profile.id) : Promise.resolve([])));
  if (ready && !profile) return <Redirect href="/login" />;
  if (!profile) return null;

  const pending = (mine.data ?? []).filter((i) => i.status === 'pending').length;
  const two = wide || tablet;

  const left = (
    <View style={styles.col}>
      <MeetChecklist userId={profile.id} />
      <AskTeam userId={profile.id} />
    </View>
  );
  const right = (
    <View style={[styles.col, wide && { maxWidth: 400 }]}>
      <Emergency />
      <HowItWorks />
      <Faq />
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {wide && <UserTopNav />}
      <ScrollView contentContainerStyle={[styles.page, { paddingHorizontal: pad }, wide && styles.pageWide]} keyboardShouldPersistTaps="handled">
        <Ground style={styles.hero}>
          <View style={styles.heroInner}>
            <BackButton />
            <View style={{ gap: 6, flex: 1, minWidth: 240 }}>
              <Text style={styles.title} accessibilityRole="header">
                {t('Siguria dhe ndihma')}
              </Text>
              <Text style={styles.lead}>{t('Gjithçka që të duhet për ta kthyer një send pa rrezik, dhe ekipi kur të duhet.')}</Text>
              <View style={styles.status}>
                <StatusPill
                  icon={BadgeCheck}
                  good={!profile.is_blocked}
                  label={profile.is_blocked ? t('Llogaria jote është e bllokuar') : t('Llogaria jote është aktive')}
                />
                {pending > 0 && <StatusPill icon={Clock} label={t('{n} postime presin miratimin', { n: pending })} onPress={() => router.push('/profile')} />}
                {unread > 0 && <StatusPill icon={MessageSquare} label={t('{n} mesazhe të palexuara', { n: unread })} onPress={() => router.push('/messages')} />}
              </View>
            </View>
          </View>
        </Ground>

        {two ? (
          <View style={styles.cols}>
            {left}
            {right}
          </View>
        ) : (
          <>
            {left}
            {right}
          </>
        )}
        <View style={{ paddingVertical: 24 }}>
          <LegalLinks center />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatusPill({ icon: Icon, label, good, onPress }: { icon: LucideIcon; label: string; good?: boolean; onPress?: () => void }) {
  const body = (
    <>
      <Icon size={15} color={good ? colors.found : colors.text} />
      <Text style={[styles.pillText, good && { color: colors.found }]}>{label}</Text>
    </>
  );
  if (!onPress) return <View style={styles.pill}>{body}</View>;
  return (
    <Pressable role="link" onPress={onPress} style={(s: Hover) => [styles.pill, s.hovered && { borderColor: ink(0.2) }]}>
      {body}
    </Pressable>
  );
}

function Card({ icon: Icon, title, sub, right, children, tone }: { icon: LucideIcon; title: string; sub?: string; right?: ReactNode; children: ReactNode; tone?: 'lost' }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHead}>
        <View style={[styles.cardIcon, tone === 'lost' && { backgroundColor: colors.lostBg }]}>
          <Icon size={18} color={tone === 'lost' ? colors.lost : colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.cardTitle} accessibilityRole="header">
            {title}
          </Text>
          {!!sub && <Text style={styles.muted}>{sub}</Text>}
        </View>
        {right}
      </View>
      <View style={styles.cardBody}>{children}</View>
    </View>
  );
}

/** A personal checklist before meeting someone to hand over an item; remembered on this device. */
function MeetChecklist({ userId }: { userId: string }) {
  const t = useT();
  const [done, setDone] = useState<string[]>(() => loadChecks(userId));
  const toggle = (k: string) => {
    const next = done.includes(k) ? done.filter((x) => x !== k) : [...done, k];
    setDone(next);
    saveChecks(userId, next);
  };
  const all = done.length === CHECKS.length;
  return (
    <Card
      icon={ListChecks}
      title={t('Para se të takohesh')}
      sub={t('Shëno çdo hap. Ruhet në këtë pajisje.')}
      right={
        done.length > 0 ? (
          <Pressable
            aria-label={t('Fillo nga e para')}
            onPress={() => {
              setDone([]);
              saveChecks(userId, []);
            }}
            style={(s: Hover) => [styles.reset, s.hovered && { backgroundColor: colors.hover }]}>
            <RotateCcw size={16} color={colors.muted} />
          </Pressable>
        ) : undefined
      }>
      <View style={styles.progressRow}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${(done.length / CHECKS.length) * 100}%` }, all && { backgroundColor: colors.found }]} />
        </View>
        <Text style={styles.progressText}>
          {done.length}/{CHECKS.length}
        </Text>
      </View>
      <View style={{ gap: 6 }}>
        {CHECKS.map((c) => {
          const on = done.includes(c.key);
          return (
            <Pressable
              key={c.key}
              role="checkbox"
              aria-checked={on}
              onPress={() => toggle(c.key)}
              style={(s: Hover) => [styles.check, on && styles.checkOn, !on && s.hovered && { backgroundColor: colors.surfaceHover }]}>
              <View style={[styles.box, on && styles.boxOn]}>{on && <Check size={14} color={colors.onPrimary} strokeWidth={3} />}</View>
              <Text style={[styles.checkText, on && { color: colors.muted }]}>{t(c.text)}</Text>
            </Pressable>
          );
        })}
      </View>
      {all && (
        <View style={styles.ready} role="status">
          <ShieldCheck size={18} color={colors.found} />
          <Text style={styles.readyText}>{t('Gati për takim. Nëse diçka nuk të duket në rregull, ndalo dhe na shkruaj.')}</Text>
        </View>
      )}
    </Card>
  );
}

/** Write to the Foundly team; answers show up here. */
function AskTeam({ userId }: { userId: string }) {
  const t = useT();
  const { data, error, reload } = useQuery(`support|${userId}`, () => mySupportRequests(userId));
  const [topic, setTopic] = useState<SupportTopic>('money');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [focus, setFocus] = useState(false);

  async function send() {
    setBusy(true);
    try {
      await sendSupportRequest(userId, topic, message);
      setMessage('');
      reload();
      notify(t('Mesazhi u dërgua te ekipi'), t('Përgjigjen e sheh këtu, zakonisht brenda një dite.'), 'success');
    } catch (e) {
      notify(t('Nuk u dërgua'), (e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card icon={LifeBuoy} title={t('Kërko ndihmë nga ekipi')} sub={t('Na shkruaj për një problem; përgjigja vjen këtu.')}>
      <View style={styles.topics} role="radiogroup" aria-label={t('Tema')}>
        {TOPICS.map((x) => (
          <Chip key={x.key} label={t(x.label)} selected={topic === x.key} onPress={() => setTopic(x.key)} />
        ))}
      </View>
      <View>
        <TextInput
          value={message}
          onChangeText={setMessage}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          multiline
          maxLength={2000}
          placeholder={topic === 'money' ? t('p.sh. Përdoruesi te postimi “iPhone 13” më kërkoi 50€ para se të ma kthejë.') : t('Shkruaj çfarë ndodhi…')}
          placeholderTextColor={colors.muted}
          aria-label={t('Mesazhi për ekipin')}
          style={[styles.textarea, focus && styles.textareaFocus]}
        />
        <Text style={styles.counter}>{message.length}/2000</Text>
      </View>
      <View style={styles.rowEnd}>
        <Button label={t('Dërgo te ekipi')} icon={<Send size={16} color={colors.onPrimary} />} loading={busy} disabled={message.trim().length < 5} onPress={send} />
      </View>

      {error && <Text style={styles.err}>{error}</Text>}
      {!!data?.length && (
        <View style={{ gap: 10 }}>
          <Text style={styles.label}>{t('Kërkesat e mia')}</Text>
          {data.map((r) => (
            <RequestRow key={r.id} r={r} />
          ))}
        </View>
      )}
    </Card>
  );
}

function RequestRow({ r }: { r: SupportRequest }) {
  const t = useT();
  const topic = TOPICS.find((x) => x.key === r.topic)?.label ?? 'Tjetër';
  const st =
    r.status === 'open'
      ? { label: t('Në pritje'), bg: colors.sunken, fg: colors.textSoft }
      : r.status === 'answered'
        ? { label: t('U përgjigj'), bg: colors.foundBg, fg: colors.found }
        : { label: t('Mbyllur'), bg: colors.sunken, fg: colors.muted };
  return (
    <View style={styles.req}>
      <View style={styles.reqHead}>
        <Text style={styles.reqTopic}>{t(topic)}</Text>
        <Text style={[styles.reqStatus, { backgroundColor: st.bg, color: st.fg }]}>{st.label}</Text>
        <Text style={[styles.muted, { marginLeft: 'auto' }]}>{timeAgo(r.created_at)}</Text>
      </View>
      <Text style={styles.reqText}>{r.message}</Text>
      {!!r.admin_reply && (
        <View style={styles.reply}>
          <Text style={styles.replyWho}>
            {t('Ekipi i Foundly')}
            {r.answered_at ? ` · ${timeAgo(r.answered_at)}` : ''}
          </Text>
          <Text style={styles.reqText}>{r.admin_reply}</Text>
        </View>
      )}
    </View>
  );
}

function Emergency() {
  const t = useT();
  const nums = [
    { n: '112', label: t('Emergjenca'), icon: Siren },
    { n: '192', label: t('Policia'), icon: ShieldCheck },
    { n: '194', label: t('Ambulanca'), icon: Ambulance },
  ];
  return (
    <Card icon={Siren} title={t('Numrat e emergjencës')} sub={t('Nëse je në rrezik, telefono menjëherë.')} tone="lost">
      <View style={styles.nums}>
        {nums.map((x) => {
          const Icon = x.icon;
          return (
            <Pressable
              key={x.n}
              role="link"
              aria-label={`${x.label} ${x.n}`}
              onPress={() => Linking.openURL(`tel:${x.n}`)}
              style={(s: Hover) => [styles.num, s.hovered && { borderColor: ink(0.2), transform: [{ translateY: -1 }] }]}>
              <Icon size={18} color={colors.lost} />
              <Text style={styles.numN}>{x.n}</Text>
              <Text style={styles.muted}>{x.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.muted}>{t('Një dokument të gjetur mund ta dorëzosh në stacionin më të afërt të Policisë.')}</Text>
    </Card>
  );
}

function HowItWorks() {
  const t = useT();
  const steps = [
    { icon: Flag, text: 'Postoje sendin me qytetin, vendin dhe kohën' },
    { icon: Clock, text: 'Një admin e kontrollon, zakonisht brenda pak orësh' },
    { icon: MessageSquare, text: 'Bisedoni në Foundly dhe bëni pyetjen e verifikimit' },
    { icon: ShieldCheck, text: 'Takohuni në një vend publik, pa asnjë pagesë' },
    { icon: BadgeCheck, text: 'Shëno “U kthye te pronari” te postimi' },
  ];
  return (
    <Card icon={ListChecks} title={t('Si funksionon')}>
      <View style={{ gap: 0 }}>
        {steps.map((s, i) => {
          const Icon = s.icon;
          return (
            <View key={s.text} style={styles.step}>
              <View style={styles.stepRail}>
                <View style={styles.stepDot}>
                  <Icon size={15} color={colors.primary} />
                </View>
                {i < steps.length - 1 && <View style={styles.stepLine} />}
              </View>
              <Text style={styles.stepText}>{t(s.text)}</Text>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

function Faq() {
  const t = useT();
  const [open, setOpen] = useState<number | null>(0);
  return (
    <Card icon={CircleAlert} title={t('Pyetjet më të shpeshta')}>
      <View style={{ marginHorizontal: -20, marginBottom: -20 }}>
        {FAQ.map((f, i) => {
          const on = open === i;
          return (
            <View key={f.q} style={styles.faq}>
              <Pressable aria-expanded={on} onPress={() => setOpen(on ? null : i)} style={(s: Hover) => [styles.faqQ, s.hovered && { backgroundColor: colors.surfaceHover }]}>
                <Text style={styles.faqQText}>{t(f.q)}</Text>
                <ChevronDown size={18} color={colors.muted} style={{ transform: [{ rotate: on ? '180deg' : '0deg' }] }} />
              </Pressable>
              {on && <Text style={styles.faqA}>{t(f.a)}</Text>}
            </View>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  page: { paddingTop: 16, paddingBottom: 48, gap: 20 },
  pageWide: { paddingTop: 32, paddingBottom: 72, gap: 24 },
  hero: { borderRadius: 24 },
  heroInner: { flexDirection: 'row', alignItems: 'flex-start', gap: 16, padding: 24, flexWrap: 'wrap' },
  title: { fontSize: 28, lineHeight: 32, fontFamily: font.medium, letterSpacing: -0.8, color: colors.text },
  lead: { fontSize: 15, lineHeight: 22, fontFamily: font.regular, color: colors.textSoft, maxWidth: 560 },
  status: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, minHeight: 34, borderRadius: 99, backgroundColor: colors.glassCard, borderWidth: 1, borderColor: ink(0.06) },
  pillText: { fontSize: 13, fontFamily: font.medium, color: colors.text },
  cols: { flexDirection: 'row', alignItems: 'flex-start', gap: 20 },
  col: { flex: 1, gap: 20, minWidth: 0 },
  card: { ...panel, borderRadius: 20, overflow: 'hidden' },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 18 },
  cardIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 17, fontFamily: font.medium, letterSpacing: -0.3, color: colors.text },
  cardBody: { padding: 20, gap: 14 },
  muted: { fontSize: 13, lineHeight: 18, fontFamily: font.regular, color: colors.muted },
  label: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  err: { fontSize: 13, fontFamily: font.regular, color: colors.lost },
  rowEnd: { flexDirection: 'row', justifyContent: 'flex-end' },
  reset: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  progressTrack: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.track, overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 3, backgroundColor: colors.primary },
  progressText: { fontSize: 13, fontFamily: font.medium, color: colors.muted, minWidth: 28, textAlign: 'right' },
  check: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: ink(0.07) },
  checkOn: { backgroundColor: colors.primaryLight, borderColor: 'transparent' },
  box: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: ink(0.3), alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkText: { flex: 1, fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: colors.text },
  ready: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, backgroundColor: colors.foundBg },
  readyText: { flex: 1, fontSize: 14, lineHeight: 20, fontFamily: font.medium, color: colors.found },
  topics: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  textarea: {
    minHeight: 110,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: ink(0.14),
    backgroundColor: colors.card,
    fontSize: 15,
    lineHeight: 21,
    fontFamily: font.regular,
    color: colors.text,
    textAlignVertical: 'top',
    outlineStyle: 'none',
  } as object,
  textareaFocus: { borderColor: colors.primary },
  counter: { position: 'absolute', right: 12, bottom: 8, fontSize: 12, fontFamily: font.regular, color: colors.muted },
  req: { gap: 8, padding: 14, borderRadius: 14, backgroundColor: colors.surfaceHover, borderWidth: 1, borderColor: ink(0.06) },
  reqHead: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  reqTopic: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  reqStatus: { fontSize: 12, fontFamily: font.medium, paddingHorizontal: 9, paddingVertical: 2, borderRadius: 99, overflow: 'hidden' },
  reqText: { fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: colors.text },
  reply: { gap: 4, padding: 12, borderRadius: 12, backgroundColor: colors.primaryLight, borderLeftWidth: 3, borderLeftColor: colors.primary },
  replyWho: { fontSize: 12, fontFamily: font.medium, color: colors.primary },
  nums: { flexDirection: 'row', gap: 8 },
  num: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 14, borderRadius: 14, borderWidth: 1, borderColor: ink(0.08), backgroundColor: colors.card },
  numN: { fontSize: 22, fontFamily: font.medium, letterSpacing: -0.5, color: colors.text },
  step: { flexDirection: 'row', gap: 12 },
  stepRail: { alignItems: 'center', width: 32 },
  stepDot: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  stepLine: { flex: 1, width: 2, minHeight: 14, backgroundColor: colors.primaryTint, marginVertical: 2 },
  stepText: { flex: 1, fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: colors.text, paddingTop: 6, paddingBottom: 14 },
  faq: { borderTopWidth: 1, borderTopColor: ink(0.06) },
  faqQ: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 20, paddingVertical: 12 },
  faqQText: { flex: 1, fontSize: 14, lineHeight: 20, fontFamily: font.medium, color: colors.text },
  faqA: { fontSize: 14, lineHeight: 21, fontFamily: font.regular, color: colors.textSoft, paddingHorizontal: 20, paddingBottom: 16 },
});
