import { router } from 'expo-router';
import { Check, CircleCheck, Clock, KeyRound, LifeBuoy, Lock, PartyPopper, RotateCcw, Send, X } from 'lucide-react-native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View, type PressableStateCallbackType } from 'react-native';

import { cn } from '@/lib/cn';
import { Button } from '@/components/button';
import { useQuery } from '@/hooks/use-query';
import { MAX_CLAIM_TRIES, chatClaims, chatLocked, decideClaim, getItem, markReturned, rejectClaim, submitClaim, watchClaims, withdrawClaim } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { confirm, notify } from '@/lib/notify';
import type { Claim, ClaimPart, ConversationSummary, Item } from '@/lib/types';
import { colors, font, ink } from '@/theme';

type Hover = PressableStateCallbackType & { hovered?: boolean };
type Tone = 'neutral' | 'good' | 'bad';

export type ClaimState = {
  item: Item | null;
  claims: Claim[];
  ready: boolean;
  /** a chat about a FOUND item stays closed until the finder accepts the answers */
  locked: boolean;
  reload: () => void;
};

/** Loads the item and the answers sent in this chat, live. Every chat opens only after the post's owner accepts the answers. */
export function useClaimState(c: ConversationSummary | null): ClaimState {
  const itemId = c?.item_id ?? 0;
  const cid = c?.id ?? 0;
  const item = useQuery(`item|${itemId}`, () => (itemId ? getItem(itemId) : Promise.resolve(null)));
  const claims = useQuery(`claims|${cid}`, () => (cid ? chatClaims(cid) : Promise.resolve([] as Claim[])));
  const reloads = useRef([claims.reload, item.reload]);
  useEffect(() => {
    reloads.current = [claims.reload, item.reload];
  });
  useEffect(() => (cid ? watchClaims(cid, () => reloads.current[0]()) : undefined), [cid]);
  const has = !!c?.item_kind;
  return {
    item: item.data ?? null,
    claims: claims.data ?? [],
    ready: !has || (!item.loading && !claims.loading),
    locked: has && chatLocked(c?.item_kind, claims.data),
    reload: () => reloads.current.forEach((r) => r()),
  };
}

function useRun(reload: () => void) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  async function run(action: () => Promise<void>, done?: string) {
    setBusy(true);
    try {
      await action();
      reload();
      if (done) notify(done, undefined, 'success');
    } catch (e) {
      notify(t('Veprimi dështoi'), (e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  }
  return { busy, run };
}

/** The slim bar above an OPEN chat: the owner was confirmed, or the item went back. */
export function ClaimBar({ c, s }: { c: ConversationSummary; s: ClaimState }) {
  const t = useT();
  const { busy, run } = useRun(s.reload);
  if (s.locked || !s.item) return null;
  const other = c.other_name.split(' ')[0];
  if (s.item.status === 'returned') {
    return (
      <View className="flex-row items-center gap-2.5 mx-3 mt-2.5 px-3.5 py-[9px] rounded-[12px] flex-wrap" style={{ backgroundColor: colors.foundBg }} role="status">
        <PartyPopper size={17} color={colors.found} />
        <Text className="flex-1 min-w-[180px] text-[13.5px] leading-[19px] font-strong text-text">{t('Sendi u kthye te pronari')}</Text>
      </View>
    );
  }
  const item = s.item;
  const lostPost = item.kind === 'lost';
  const text = c.i_am_owner
    ? lostPost
      ? t('Konfirmove që {name} e ka sendin tënd. Takohuni në një vend publik, mos paguaj para paraprakisht.', { name: other })
      : t('Konfirmove që {name} është pronari. Takohuni në një vend publik.', { name: other })
    : lostPost
      ? t('{name} konfirmoi që ky është sendi që humbi. Takohuni në një vend publik dhe mos kërko shpërblim.', { name: other })
      : t('{name} konfirmoi që sendi është i yti. Takohuni në një vend publik, mos paguaj asgjë.', { name: other });
  return (
    <View className="flex-row items-center gap-2.5 mx-3 mt-2.5 px-3.5 py-[9px] rounded-[12px] flex-wrap" style={{ backgroundColor: colors.foundBg }} role="status">
      <CircleCheck size={17} color={colors.found} />
      <Text className="flex-1 min-w-[180px] text-[13.5px] leading-[19px] font-strong text-text">{text}</Text>
      {c.i_am_owner && (
        <Button
          small
          icon={<PartyPopper size={15} color={colors.onPrimary} />}
          label={lostPost ? t('E mora sendin') : t('U kthye te pronari')}
          loading={busy}
          onPress={() =>
            confirm(
              lostPost ? t('E shënon si të marrë?') : t('E shënon si të kthyer?'),
              t('Postimi do të shfaqet si i zgjidhur.'),
              () => run(() => markReturned(item.id), lostPost ? t('Sa mirë që e more sendin!') : t('Faleminderit që e ktheve sendin!')),
              lostPost ? t('Po, e mora') : t('Po, u kthye'),
              false,
            )
          }
        />
      )}
    </View>
  );
}

/** Shown in place of the composer while the chat is closed. */
export function LockedComposer({ c, s }: { c: ConversationSummary; s: ClaimState }) {
  const t = useT();
  const other = c.other_name.split(' ')[0];
  const text =
    s.item?.status === 'returned'
      ? t('Sendi u kthye te pronari')
      : s.item?.status === 'closed'
        ? t('Postimi u mbyll nga autori.')
      : c.i_am_owner
        ? t('Biseda hapet pasi t’i konfirmosh përgjigjet e {name}.', { name: other })
        : t('Biseda hapet pasi {name} t’i konfirmojë përgjigjet e tua.', { name: other });
  return (
    <View className="flex-row items-center justify-center gap-2 py-3.5 px-4" role="status">
      <Lock size={16} color={colors.muted} />
      <Text className="text-[13.5px] leading-[19px] font-strong text-muted text-center shrink">{text}</Text>
    </View>
  );
}

/** The verification step inside a CLOSED chat (found and lost posts; the roles flip with the kind). */
export function ClaimSteps({ c, me, s }: { c: ConversationSummary; me: string; s: ClaimState }) {
  const t = useT();
  const { busy, run } = useRun(s.reload);
  const [answer, setAnswer] = useState('');
  const [where, setWhere] = useState('');
  const [when, setWhen] = useState('');
  // the post's owner: "doesn't match" picker
  const [rejecting, setRejecting] = useState(false);
  // marking wrong answers happens on the answers above the buttons: bring them into view (short screens)
  useEffect(() => {
    if (rejecting && Platform.OS === 'web') document.getElementById('claim-review')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [rejecting]);
  const [wrong, setWrong] = useState<ClaimPart[]>([]);
  const [note, setNote] = useState('');

  const latest = s.claims.find((x) => x.status !== 'withdrawn') ?? null;
  // after a "doesn't match", the form starts from the last answers so only the wrong ones need changing
  const [filledFrom, setFilledFrom] = useState<number | null>(null);
  if (!c.i_am_owner && latest?.status === 'rejected' && filledFrom !== latest.id) {
    setFilledFrom(latest.id);
    setAnswer(latest.answer);
    setWhere(latest.answer_where ?? '');
    setWhen(latest.answer_when ?? '');
  }

  if (!s.item || !s.locked) return null;
  const it = s.item;
  if (it.status === 'returned' || it.status === 'closed') return null;
  const other = c.other_name.split(' ')[0];
  const rejected = s.claims.filter((x) => x.status === 'rejected').length;
  const triesLeft = MAX_CLAIM_TRIES - rejected;
  const lostPost = it.kind === 'lost';
  const question = it.verification_question?.trim() || null;
  const qLabel = question ?? (lostPost ? t('Një detaj që e sheh vetëm kush e ka sendin') : t('Një detaj që e di vetëm pronari'));
  // the same answers, worded for whoever is looking
  const labels: [string, string, string] = c.i_am_owner
    ? [qLabel, lostPost ? t('Ku e gjeti') : t('Ku e humbi'), lostPost ? t('Kur e gjeti') : t('Kur e humbi')]
    : [qLabel, lostPost ? t('Ku e gjete?') : t('Ku e humbe?'), lostPost ? t('Kur e gjete?') : t('Kur e humbe?')];
  const partLabel: Record<ClaimPart, string> = { answer: t('Pyetja'), where: t('Vendi'), when: t('Koha') };

  // ---------- the post's owner decides ----------
  if (c.i_am_owner) {
    if (latest?.status === 'pending') {
      const toggle = (p: ClaimPart) => setWrong((w) => (w.includes(p) ? w.filter((x) => x !== p) : [...w, p]));
      const cancel = () => {
        setRejecting(false);
        setWrong([]);
        setNote('');
      };
      return (
        <Card tone="neutral" icon={<KeyRound size={18} color={colors.primary} />} title={t('{name} dërgoi përgjigjet', { name: other })} sub={timeAgo(latest.created_at)}>
          <View nativeID="claim-review" />
          <Answers claim={latest} labels={labels} marked={rejecting ? wrong : undefined} onToggle={rejecting ? toggle : undefined} />
          {!rejecting ? (
            <>
              <Text className="flex-1 min-w-[180px] text-[13px] leading-[18px] font-body text-muted">
                {lostPost ? t('Krahasoji me sendin tënd dhe me vendin e kohën ku e humbe.') : t('Krahasoji me sendin dhe me vendin e kohën ku e gjete.')}{' '}
                {t('Nëse përputhen, biseda hapet dhe caktoni takimin.')}
              </Text>
              <View className="flex-row justify-end gap-2 flex-wrap">
                <Button small variant="secondary" icon={<X size={15} color={colors.text} />} label={t('Nuk përputhen')} disabled={busy} onPress={() => setRejecting(true)} />
                <Button
                  small
                  icon={<Check size={15} color={colors.onPrimary} />}
                  label={t('Përputhen, hap bisedën')}
                  loading={busy}
                  onPress={() =>
                    confirm(
                      lostPost ? t('Konfirmo që {name} e ka sendin tënd?', { name: other }) : t('Konfirmo që {name} është pronari?', { name: other }),
                      t('Biseda hapet dhe përgjigjet e tjera për këtë send mbyllen.'),
                      () => run(() => decideClaim(latest.id, true), lostPost ? t('U konfirmua, biseda u hap') : t('Pronari u konfirmua')),
                      t('Po, konfirmo'),
                      false,
                    )
                  }
                />
              </View>
            </>
          ) : (
            <View className="gap-2.5">
              <Text className="text-[14.5px] font-strong text-text">{t('Shëno lart cilat nuk përputhen')}</Text>
              <Text className="flex-1 min-w-[180px] text-[13px] leading-[18px] font-body text-muted">{t('{name} e sheh këtë dhe mund t’i ndreqë. I kanë mbetur {n} prova.', { name: other, n: triesLeft })}</Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                maxLength={200}
                placeholder={t('Shënim për {name} (opsionale), p.sh. “Ngjyra nuk është ajo”', { name: other })}
                placeholderTextColor={colors.muted}
                aria-label={t('Shënim për {name}', { name: other })}
                className="min-h-11 px-3 py-2.5 rounded-[12px] border border-ink-14 bg-bg text-[15px] leading-[21px] font-body text-text" style={styles.input}
              />
              <Text className="-mt-1 text-[12.5px] font-body text-muted">{t('Mos e shkruaj përgjigjen e saktë.')}</Text>
              <View className="flex-row justify-end gap-2 flex-wrap">
                <Button small variant="secondary" label={t('Anulo')} disabled={busy} onPress={cancel} />
                <Button
                  small
                  variant="danger"
                  icon={<X size={15} color={colors.onPrimary} />}
                  label={t('Dërgo: nuk përputhen')}
                  loading={busy}
                  disabled={!wrong.length}
                  onPress={() =>
                    run(async () => {
                      await rejectClaim(latest.id, wrong, note);
                      cancel();
                    }, t('{name} u njoftua që nuk përputhen', { name: other }))
                  }
                />
              </View>
            </View>
          )}
        </Card>
      );
    }
    if (latest?.status === 'rejected') {
      return triesLeft <= 0 ? (
        <Card tone="bad" icon={<X size={18} color={colors.lost} />} title={t('{name} i përdori të 3 provat', { name: other })} sub={t('Biseda mbetet e mbyllur. Nëse të duket mashtrim, na njofto.')}>
          <View className="flex-row justify-end gap-2 flex-wrap">
            <Button small variant="secondary" icon={<LifeBuoy size={15} color={colors.text} />} label={t('Siguria dhe ndihma')} onPress={() => router.push('/help')} />
          </View>
        </Card>
      ) : (
        <Card
          tone="neutral"
          icon={<Clock size={18} color={colors.muted} />}
          title={t('I refuzove përgjigjet e {name}', { name: other })}
          sub={t('{name} mund t’i ndreqë dhe t’i dërgojë sërish. I kanë mbetur {n} prova.', { name: other, n: triesLeft })}
        />
      );
    }
    return (
      <Card
        tone="neutral"
        icon={<Clock size={18} color={colors.muted} />}
        title={t('Pret përgjigjet e {name}', { name: other })}
        sub={
          lostPost
            ? t('{name} duhet të tregojë: {q}, ku dhe kur e gjeti. Pastaj ti vendos.', { name: other, q: question ? t('përgjigjen e pyetjes tënde') : t('një detaj të sendit') })
            : t('{name} duhet të tregojë: {q}, ku dhe kur e humbi. Pastaj ti vendos.', { name: other, q: question ? t('përgjigjen e pyetjes tënde') : t('një detaj të sendit') })
        }
      />
    );
  }

  // ---------- the person who opened the chat answers ----------
  if (latest?.status === 'pending') {
    return (
      <Card tone="neutral" icon={<Clock size={18} color={colors.primary} />} title={t('Përgjigjet u dërguan')} sub={t('Pret që {name} t’i krahasojë · {time}', { name: other, time: timeAgo(latest.created_at) })}>
        <Answers claim={latest} labels={labels} />
        <View className="flex-row justify-end gap-2 flex-wrap">
          <Pressable onPress={() => run(() => withdrawClaim(latest.id))} style={(st: Hover) => [styles.link, st.hovered && { opacity: 0.7 }]} disabled={busy}>
            <Text className="text-[13.5px] font-strong text-primary">{t('Tërhiqi përgjigjet')}</Text>
          </Pressable>
        </View>
      </Card>
    );
  }
  if (triesLeft <= 0) {
    return (
      <Card tone="bad" icon={<X size={18} color={colors.lost} />} title={t('Nuk ke më prova për këtë send')} sub={t('Nëse sendi është vërtet i yti, shko me një dokument te stacioni i policisë ose na shkruaj.')}>
        {latest && <WrongNotice claim={latest} other={other} partLabel={partLabel} />}
        <View className="flex-row justify-end gap-2 flex-wrap">
          <Button small variant="secondary" icon={<LifeBuoy size={15} color={colors.text} />} label={t('Siguria dhe ndihma')} onPress={() => router.push('/help')} />
        </View>
      </Card>
    );
  }

  const wasRejected = latest?.status === 'rejected';
  const wrongNow = wasRejected ? (latest?.wrong_parts ?? []) : [];
  const ok = answer.trim().length >= 2 && where.trim().length >= 2 && when.trim().length >= 2;
  return (
    <Card
      tone={wasRejected ? 'bad' : 'neutral'}
      icon={wasRejected ? <RotateCcw size={18} color={colors.lost} /> : <KeyRound size={18} color={colors.primary} />}
      title={wasRejected ? t('Ndreqi përgjigjet dhe provo sërish') : lostPost ? t('Trego që e ke gjetur sendin') : t('Dëshmo që sendi është i yti')}
      sub={wasRejected ? t('Të kanë mbetur {n} prova.', { n: triesLeft }) : t('Përgjigju 3 pyetjeve. Biseda me {name} hapet kur t’i konfirmojë.', { name: other })}>
      {wasRejected && latest && <WrongNotice claim={latest} other={other} partLabel={partLabel} />}
      <Field
        n={1}
        label={qLabel}
        value={answer}
        onChange={setAnswer}
        multiline
        max={500}
        wrong={wrongNow.includes('answer')}
      />
      <Field
        n={2}
        label={labels[1]}
        placeholder={lostPost ? t('P.sh. në autobusin 4, në ndenjëset e pasme') : t('P.sh. te parku i qytetit, afër stolave')}
        value={where}
        onChange={setWhere}
        max={200}
        wrong={wrongNow.includes('where')}
      />
      <Field n={3} label={labels[2]} placeholder={lostPost ? t('P.sh. sot në mëngjes') : t('P.sh. të shtunën pasdite')} value={when} onChange={setWhen} max={200} wrong={wrongNow.includes('when')} />
      <View className="flex-row items-center gap-3 flex-wrap">
        <Text className="flex-1 min-w-[180px] text-[13px] leading-[18px] font-body text-muted">
          {t('Vetëm {name} i sheh përgjigjet.', { name: other })} {t('Prova {n} nga {max}', { n: rejected + 1, max: MAX_CLAIM_TRIES })}
        </Text>
        <Button
          small
          icon={<Send size={15} color={colors.onPrimary} />}
          label={t('Dërgo përgjigjet')}
          loading={busy}
          disabled={!ok}
          onPress={() => run(() => submitClaim(c.id, me, { answer, where, when }), t('Përgjigjet u dërguan'))}
        />
      </View>
    </Card>
  );
}

/** What the post's owner said didn't match, shown to the sender. */
function WrongNotice({ claim, other, partLabel }: { claim: Claim; other: string; partLabel: Record<ClaimPart, string> }) {
  const t = useT();
  const parts = claim.wrong_parts ?? [];
  return (
    <View className="p-3 rounded-[12px] bg-lost-bg gap-1">
      <Text className="text-[14px] leading-[20px] font-strong text-text">
        {parts.length
          ? t('{name} tha që nuk përputhen: {parts}', { name: other, parts: parts.map((p) => partLabel[p]).join(', ') })
          : t('{name} tha që përgjigjet nuk përputhen', { name: other })}
      </Text>
      {!!claim.reject_note && <Text className="text-[14px] leading-[20px] font-body text-text-soft">“{claim.reject_note}”</Text>}
    </View>
  );
}

function Answers({ claim, labels, marked, onToggle }: { claim: Claim; labels: [string, string, string]; marked?: ClaimPart[]; onToggle?: (p: ClaimPart) => void }) {
  const t = useT();
  const rows: [ClaimPart, string, string | null][] = [
    ['answer', labels[0], claim.answer],
    ['where', labels[1], claim.answer_where],
    ['when', labels[2], claim.answer_when],
  ];
  return (
    <View className="rounded-[14px] border border-ink-7 px-3.5">
      {rows
        .filter(([, , v]) => !!v)
        .map(([part, label, value], i) => {
          const on = !!marked?.includes(part);
          const body = (
            <>
              <Num n={i + 1} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text className="text-[12.5px] leading-[17px] font-strong text-muted">{label}</Text>
                <Text className="text-[15px] leading-[21px] font-strong text-text">{value}</Text>
              </View>
              {onToggle && <View style={[styles.mark, on && styles.markOn]}>{on ? <X size={14} color={colors.onPrimary} /> : null}</View>}
            </>
          );
          return onToggle ? (
            <Pressable
              key={part}
              role="checkbox"
              aria-checked={on}
              aria-label={t('{label}: nuk përputhet', { label })}
              onPress={() => onToggle(part)}
              style={(st: Hover) => [styles.answerRow, i > 0 && styles.answerRowLine, on && styles.answerRowWrong, st.hovered && !on && { backgroundColor: ink(0.03) }]}>
              {body}
            </Pressable>
          ) : (
            <View key={part} className={cn('flex-row gap-3 py-3 items-start', i > 0 && 'border-t border-t-ink-7')}>
              {body}
            </View>
          );
        })}
    </View>
  );
}

function Field({ n, label, help, placeholder, value, onChange, multiline, max, wrong }: { n: number; label: string; help?: string; placeholder?: string; value: string; onChange: (v: string) => void; multiline?: boolean; max: number; wrong?: boolean }) {
  const t = useT();
  const [focus, setFocus] = useState(false);
  return (
    <View className="gap-2">
      <View className="flex-row items-center gap-2.5">
        <Num n={n} />
        <Text className="flex-1 text-[14.5px] leading-[20px] font-strong text-text">{label}</Text>
        {wrong && <Text className="text-[12px] font-strong text-lost">{t('Nuk përputhej')}</Text>}
      </View>
      {!!help && <Text className="ml-8 -mt-1 text-[12.5px] leading-[17px] font-body text-muted">{help}</Text>}
      <TextInput
        value={value}
        onChangeText={onChange}
        multiline={multiline}
        maxLength={max}
        placeholder={placeholder ?? t('Përgjigjja jote…')}
        placeholderTextColor={colors.muted}
        aria-label={label}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={[styles.input, multiline && { minHeight: 72 }, wrong && styles.inputWrong, focus && styles.inputFocus]}
      />
    </View>
  );
}

function Num({ n }: { n: number }) {
  return (
    <View className="w-[22px] h-[22px] rounded-[11px] items-center justify-center bg-ink-7 mt-px">
      <Text className="text-[12px] font-strong text-text-soft">{n}</Text>
    </View>
  );
}

const CHIP: Record<Tone, string> = { neutral: colors.primaryLight, good: colors.foundBg, bad: colors.lostBg };

function Card({ tone, icon, title, sub, children }: { tone: Tone; icon: ReactNode; title: string; sub?: string; children?: ReactNode }) {
  return (
    <View className="w-full max-w-[560px] self-center my-2 p-[18px] gap-4 rounded-[18px] border border-ink-8 bg-card" role="region" aria-label={title}>
      <View className="flex-row items-start gap-3">
        <View className="w-[38px] h-[38px] rounded-[11px] items-center justify-center" style={{ backgroundColor: CHIP[tone] }}>{icon}</View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text className="text-[16px] leading-[22px] font-strong text-text tracking-[-0.2px]">{title}</Text>
          {!!sub && <Text className="text-[13.5px] leading-[19px] font-body text-muted">{sub}</Text>}
        </View>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  answerRow: { flexDirection: 'row', gap: 12, paddingVertical: 12, alignItems: 'flex-start' },
  answerRowLine: { borderTopWidth: 1, borderTopColor: ink(0.07) },
  input: {
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ink(0.14),
    backgroundColor: colors.bg,
    fontSize: 15,
    lineHeight: 21,
    fontFamily: font.regular,
    color: colors.text,
    textAlignVertical: 'top',
    outlineStyle: 'none',
  } as object,
  inputFocus: { borderColor: colors.primary },
  inputWrong: { borderColor: colors.lost },
  answerRowWrong: { backgroundColor: colors.lostBg, marginHorizontal: -14, paddingHorizontal: 14 },
  mark: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: ink(0.25), alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  markOn: { backgroundColor: colors.lost, borderColor: colors.lost },
  link: { minHeight: 32, justifyContent: 'center' },
});
