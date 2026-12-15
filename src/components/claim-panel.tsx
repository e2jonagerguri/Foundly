import { Check, CircleCheck, Clock, KeyRound, PartyPopper, RotateCcw, Send, X } from 'lucide-react-native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type PressableStateCallbackType } from 'react-native';

import { Button } from '@/components/button';
import { useQuery } from '@/hooks/use-query';
import { MAX_CLAIM_TRIES, chatClaims, decideClaim, getItem, markReturned, submitClaim, watchClaims, withdrawClaim } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { confirm, notify } from '@/lib/notify';
import type { ConversationSummary } from '@/lib/types';
import { colors, font, ink } from '@/theme';

type Hover = PressableStateCallbackType & { hovered?: boolean };
type Tone = 'neutral' | 'wait' | 'good' | 'bad';

/**
 * Claim with verification, pinned under the chat header for a FOUND item:
 * the person who lost it answers the finder's question; the finder sees the answer and decides.
 */
export function ClaimPanel({ c, me }: { c: ConversationSummary; me: string }) {
  const t = useT();
  const item = useQuery(`item|${c.item_id}`, () => getItem(c.item_id));
  const claims = useQuery(`claims|${c.id}`, () => chatClaims(c.id));
  const reload = useRef(claims.reload);
  const reloadItem = useRef(item.reload);
  useEffect(() => {
    reload.current = claims.reload;
    reloadItem.current = item.reload;
  });
  useEffect(() => watchClaims(c.id, () => reload.current()), [c.id]);

  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);

  if (c.item_kind !== 'found' || !item.data) return null;
  const it = item.data;
  const finder = c.i_am_owner;
  const other = c.other_name.split(' ')[0];
  const list = claims.data ?? [];
  const latest = list.find((x) => x.status !== 'withdrawn') ?? null;
  const rejected = list.filter((x) => x.status === 'rejected' && x.claimant_id === me).length;
  const triesLeft = MAX_CLAIM_TRIES - rejected;
  const question = it.verification_question?.trim();

  async function run(action: () => Promise<void>, done?: string) {
    setBusy(true);
    try {
      await action();
      reload.current();
      reloadItem.current();
      if (done) notify(done, undefined, 'success');
    } catch (e) {
      notify(t('Veprimi dështoi'), (e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  }

  // ---------- the item already went back ----------
  if (it.status === 'returned') {
    return <Bar tone="good" icon={<PartyPopper size={18} color={colors.found} />} title={t('Sendi u kthye te pronari')} />;
  }

  // ---------- finder's side ----------
  if (finder) {
    if (!latest) {
      return (
        <Bar
          tone="neutral"
          icon={<KeyRound size={18} color={colors.muted} />}
          title={question ? t('Kur {name} përgjigjet pyetjes së verifikimit, përgjigjja del këtu.', { name: other }) : t('Kur {name} përshkruan një detaj të sendit, e sheh këtu.', { name: other })}
        />
      );
    }
    if (latest.status === 'pending') {
      return (
        <Card tone="wait" icon={<KeyRound size={18} color={colors.primary} />} title={t('{name} dërgoi përgjigjen', { name: other })} meta={timeAgo(latest.created_at)}>
          <View style={styles.qa}>
            <Text style={styles.qLabel}>{question ? t('Pyetja jote') : t('Kërkesa')}</Text>
            <Text style={styles.qText}>{question ?? t('Përshkruaj një detaj që e di vetëm pronari.')}</Text>
            <Text style={[styles.qLabel, { marginTop: 8 }]}>{t('Përgjigjja e {name}', { name: other })}</Text>
            <Text style={styles.answer}>“{latest.answer}”</Text>
          </View>
          <Text style={styles.hint}>{t('Krahaso me sendin që ke. Nëse nuk je i sigurt, pyet edhe diçka tjetër në bisedë para se të vendosësh.')}</Text>
          <View style={styles.actions}>
            <Button
              small
              variant="secondary"
              icon={<X size={15} color={colors.text} />}
              label={t('Nuk përputhet')}
              disabled={busy}
              onPress={() => run(() => decideClaim(latest.id, false), t('{name} u njoftua që nuk përputhet', { name: other }))}
            />
            <Button
              small
              icon={<Check size={15} color={colors.onPrimary} />}
              label={t('Përputhet, është i tiji')}
              loading={busy}
              onPress={() =>
                confirm(
                  t('Konfirmo që {name} është pronari?', { name: other }),
                  t('Përgjigjet e tjera për këtë send mbyllen. Pastaj caktoni takimin në një vend publik.'),
                  () => run(() => decideClaim(latest.id, true), t('Pronari u konfirmua')),
                  t('Po, konfirmo'),
                  false,
                )
              }
            />
          </View>
        </Card>
      );
    }
    if (latest.status === 'accepted') {
      return (
        <Card tone="good" icon={<CircleCheck size={18} color={colors.found} />} title={t('Konfirmove që {name} është pronari', { name: other })}>
          <Text style={styles.body}>{t('Caktoni një vend publik dhe një orë. Kur t’ia japësh sendin, shënoje këtu.')}</Text>
          <View style={styles.actions}>
            <Button
              small
              icon={<PartyPopper size={15} color={colors.onPrimary} />}
              label={t('U kthye te pronari')}
              loading={busy}
              onPress={() =>
                confirm(t('E shënon si të kthyer?'), t('Postimi do të shfaqet si i zgjidhur.'), () => run(() => markReturned(it.id), t('Faleminderit që e ktheve sendin!')), t('Po, u kthye'), false)
              }
            />
          </View>
        </Card>
      );
    }
    return <Bar tone="neutral" icon={<X size={18} color={colors.muted} />} title={t('E refuzove përgjigjen. {name} mund të provojë sërish.', { name: other })} />;
  }

  // ---------- the person who lost it ----------
  if (latest?.status === 'accepted') {
    return (
      <Card tone="good" icon={<CircleCheck size={18} color={colors.found} />} title={t('{name} konfirmoi që sendi është i yti', { name: other })}>
        <Text style={styles.body}>{t('Caktoni takimin në një vend publik, gjatë ditës. Mos paguaj asgjë.')}</Text>
      </Card>
    );
  }
  if (latest?.status === 'pending') {
    return (
      <Card
        tone="wait"
        icon={<Clock size={18} color={colors.primary} />}
        title={t('Përgjigjja u dërgua, pret {name}', { name: other })}
        meta={timeAgo(latest.created_at)}>
        <Text style={styles.answerSmall}>“{latest.answer}”</Text>
        <View style={styles.actions}>
          <Pressable onPress={() => run(() => withdrawClaim(latest.id))} style={(s: Hover) => [styles.link, s.hovered && { opacity: 0.7 }]} disabled={busy}>
            <Text style={styles.linkText}>{t('Tërhiqe përgjigjen')}</Text>
          </Pressable>
        </View>
      </Card>
    );
  }
  if (triesLeft <= 0) {
    return <Bar tone="bad" icon={<X size={18} color={colors.lost} />} title={t('Nuk ke më prova për këtë send. Nëse mendon se është gabim, na shkruaj te “Siguria dhe ndihma”.')} />;
  }

  const wasRejected = latest?.status === 'rejected';
  if (!open) {
    return (
      <Bar
        tone={wasRejected ? 'bad' : 'neutral'}
        icon={wasRejected ? <X size={18} color={colors.lost} /> : <KeyRound size={18} color={colors.primary} />}
        title={wasRejected ? t('{name} tha që përgjigjja nuk përputhet.', { name: other }) : t('Dëshmo që sendi është i yti')}
        action={
          <Button
            small
            icon={wasRejected ? <RotateCcw size={15} color={colors.onPrimary} /> : <KeyRound size={15} color={colors.onPrimary} />}
            label={wasRejected ? t('Provo sërish ({n})', { n: triesLeft }) : t('Përgjigju')}
            onPress={() => setOpen(true)}
          />
        }
      />
    );
  }
  return (
    <Card tone="neutral" icon={<KeyRound size={18} color={colors.primary} />} title={question ? t('Pyetja e verifikimit') : t('Përshkruaj një detaj')} onClose={() => setOpen(false)}>
      <Text style={styles.question}>{question ?? t('Gjetësi nuk ka vendosur pyetje. Përshkruaj një detaj që e di vetëm pronari (ngjyra, një shenjë, çfarë ka brenda).')}</Text>
      <TextInput
        value={answer}
        onChangeText={setAnswer}
        multiline
        maxLength={500}
        autoFocus
        placeholder={t('Përgjigjja jote…')}
        placeholderTextColor={colors.muted}
        aria-label={t('Përgjigjja jote')}
        style={styles.input}
      />
      <View style={styles.footer}>
        <Text style={styles.hint}>
          {t('Vetëm {name} e sheh përgjigjen.', { name: other })} {t('{n} nga {max} prova', { n: rejected + 1, max: MAX_CLAIM_TRIES })}
        </Text>
        <Button
          small
          icon={<Send size={15} color={colors.onPrimary} />}
          label={t('Dërgo te gjetësi')}
          loading={busy}
          disabled={answer.trim().length < 2}
          onPress={() =>
            run(async () => {
              await submitClaim(c.id, me, answer);
              setAnswer('');
              setOpen(false);
            }, t('Përgjigjja u dërgua'))
          }
        />
      </View>
    </Card>
  );
}

const TONES: Record<Tone, { bg: string; border: string }> = {
  neutral: { bg: colors.surfaceHover, border: ink(0.07) },
  wait: { bg: colors.primaryLight, border: 'transparent' },
  good: { bg: colors.foundBg, border: 'transparent' },
  bad: { bg: colors.lostBg, border: 'transparent' },
};

function Bar({ tone, icon, title, action }: { tone: Tone; icon: ReactNode; title: string; action?: ReactNode }) {
  return (
    <View style={[styles.bar, { backgroundColor: TONES[tone].bg, borderColor: TONES[tone].border }]} role="status">
      {icon}
      <Text style={styles.barText}>{title}</Text>
      {action}
    </View>
  );
}

function Card({ tone, icon, title, meta, children, onClose }: { tone: Tone; icon: ReactNode; title: string; meta?: string; children: ReactNode; onClose?: () => void }) {
  const t = useT();
  return (
    <View style={[styles.card, { backgroundColor: TONES[tone].bg, borderColor: TONES[tone].border }]} role="region" aria-label={title}>
      <View style={styles.cardHead}>
        {icon}
        <Text style={styles.cardTitle}>{title}</Text>
        {!!meta && <Text style={styles.meta}>{meta}</Text>}
        {onClose && (
          <Pressable aria-label={t('Mbyll')} onPress={onClose} hitSlop={8} style={(s: Hover) => [styles.close, s.hovered && { backgroundColor: ink(0.06) }]}>
            <X size={16} color={colors.muted} />
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 12, marginTop: 10, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14, borderWidth: 1, flexWrap: 'wrap' },
  barText: { flex: 1, minWidth: 160, fontSize: 14, lineHeight: 20, fontFamily: font.medium, color: colors.text },
  card: { marginHorizontal: 12, marginTop: 10, padding: 14, gap: 10, borderRadius: 16, borderWidth: 1 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardTitle: { flex: 1, fontSize: 15, fontFamily: font.medium, color: colors.text },
  meta: { fontSize: 12, fontFamily: font.regular, color: colors.muted },
  close: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  qa: { padding: 12, borderRadius: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: ink(0.06) },
  qLabel: { fontSize: 12, fontFamily: font.medium, color: colors.muted },
  qText: { fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: colors.text },
  answer: { fontSize: 16, lineHeight: 22, fontFamily: font.medium, color: colors.text },
  answerSmall: { fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: colors.textSoft },
  body: { fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: colors.text },
  question: { fontSize: 15, lineHeight: 22, fontFamily: font.medium, color: colors.text },
  hint: { flex: 1, minWidth: 160, fontSize: 13, lineHeight: 18, fontFamily: font.regular, color: colors.muted },
  input: {
    minHeight: 64,
    padding: 12,
    borderRadius: 12,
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
  footer: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' },
  link: { minHeight: 32, justifyContent: 'center' },
  linkText: { fontSize: 13, fontFamily: font.medium, color: colors.primary },
});
