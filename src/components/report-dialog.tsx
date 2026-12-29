import { Banknote, Check, Copy, Ellipsis, Flag, IdCard, MessageSquareWarning, TriangleAlert, UserX, X, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { Button } from '@/components/button';
import { Field } from '@/components/form';
import { reportItem, trackOther } from '@/lib/api';
import { t } from '@/lib/i18n';
import { notify } from '@/lib/notify';
import { colors, ink } from '@/theme';

type Hover = PressableStateCallbackType & { hovered?: boolean };

/** Why a post is reported. The key is stored; the label is shown (in the reader's language). */
export const REPORT_REASONS: { key: string; label: string; hint: string; icon: LucideIcon }[] = [
  { key: 'money', label: 'Kërkon para', hint: 'Kërkon shpërblim ose pagesë para se ta kthejë', icon: Banknote },
  { key: 'fake', label: 'Postim i rremë ose mashtrim', hint: 'Sendi nuk duket i vërtetë ose dikush po mashtron', icon: TriangleAlert },
  { key: 'personal', label: 'Shfaq të dhëna personale', hint: 'Emër, numër telefoni ose dokument i dukshëm', icon: IdCard },
  { key: 'offensive', label: 'Përmbajtje fyese', hint: 'Fjalë ose foto fyese', icon: MessageSquareWarning },
  { key: 'duplicate', label: 'Postim i dyfishtë', hint: 'I njëjti send është postuar më shumë se një herë', icon: Copy },
  { key: 'other', label: 'Tjetër', hint: 'Diçka tjetër nuk shkon', icon: Ellipsis },
];

/** Why a person in a chat is reported. */
export const PERSON_REASONS: { key: string; label: string; hint: string; icon: LucideIcon }[] = [
  { key: 'money', label: 'Kërkon para', hint: 'Kërkon shpërblim, pagesë ose para paraprakisht', icon: Banknote },
  { key: 'not_owner', label: 'Nuk duket pronari', hint: 'Përgjigjet nuk përputhen ose po gënjen për sendin', icon: UserX },
  { key: 'scam', label: 'Mashtrim ose sjellje e dyshimtë', hint: 'Kërkon të dhëna, kode ose të takoheni në vend të izoluar', icon: TriangleAlert },
  { key: 'harassment', label: 'Fyen ose kërcënon', hint: 'Fjalë fyese, kërcënime ose ngacmim', icon: MessageSquareWarning },
  { key: 'other', label: 'Tjetër', hint: 'Diçka tjetër nuk shkon', icon: Ellipsis },
];

/** The reason as text, for reports saved with a key or (older ones) with plain text. */
export function reportReasonLabel(reason: string) {
  const r = REPORT_REASONS.find((x) => x.key === reason) ?? PERSON_REASONS.find((x) => x.key === reason);
  return r ? t(r.label) : reason === 'Raportuar nga përdoruesi' ? t('Pa arsye (raport i vjetër)') : reason;
}

/**
 * Report a post, or (with `person`) the other person in a chat: pick why, add details ("Tjetër" needs them),
 * and choose whether to share the chat about this post with the team, so an admin can check the report.
 */
export function ReportDialog({ itemId, reporterId, chatId, person, onClose }: { itemId: number; reporterId: string; chatId?: number | null; person?: { id: string; name: string }; onClose: () => void }) {
  const reasons = person ? PERSON_REASONS : REPORT_REASONS;
  const [reason, setReason] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [share, setShare] = useState(!!person); // a person report is about the chat: shared unless unticked
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const needsText = reason === 'other';
  const ready = !!reason && (!needsText || comment.trim().length >= 5);

  async function send() {
    if (!ready) return setError(reason ? t('Shkruaj shkurt çfarë nuk shkon.') : t('Zgjidh arsyen.'));
    setBusy(true);
    setError(null);
    try {
      await reportItem(itemId, reporterId, reason!, comment.trim() || undefined, chatId, share, person?.id);
      if (reason === 'other') trackOther(person ? 'person_reason' : 'report_reason', 'submit', comment);
      notify(t('Faleminderit'), t('Ekipi do ta shqyrtojë raportimin.'), 'success');
      onClose();
    } catch (e) {
      const msg = (e as Error).message;
      setError(/duplicate|unique|23505|tashmë/i.test(msg) ? t('E ke raportuar tashmë këtë postim. Ekipi po e shqyrton.') : msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View role="dialog" aria-modal aria-labelledby="report-title" style={styles.card}>
          {/* header */}
          <View className="flex-row items-start gap-3 px-6 pt-6 pb-4">
            <View className="w-11 h-11 rounded-[14px] items-center justify-center bg-lost-bg">
              <Flag size={20} color={colors.lost} />
            </View>
            <View className="flex-1 gap-0.5">
              <Text nativeID="report-title" className="text-[20px] leading-[26px] font-strong tracking-[-0.4px] text-text">
                {person ? t('Raporto {name}', { name: person.name.split(' ')[0] }) : t('Raporto postimin')}
              </Text>
              <Text className="text-[14px] leading-[20px] font-body text-muted">
                {person ? t('Për sjelljen në këtë bisedë. {name} nuk e sheh që e raportove.', { name: person.name.split(' ')[0] }) : t('Na trego çfarë nuk shkon. Ekipi e shqyrton dhe vendos.')}
              </Text>
            </View>
            <Pressable role="button" aria-label={t('Mbyll')} onPress={onClose} hitSlop={6} style={(s: Hover) => [styles.close, s.hovered && { backgroundColor: ink(0.06) }]}>
              <X size={18} color={colors.textSoft} />
            </Pressable>
          </View>

          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 4, gap: 16 }} keyboardShouldPersistTaps="handled">
            {/* reasons */}
            <View role="radiogroup" aria-label={t('Arsyeja')} className="rounded-[16px] border border-ink-8 overflow-hidden">
              {reasons.map((r, i) => {
                const on = reason === r.key;
                const Icon = r.icon;
                return (
                  <Pressable
                    key={r.key}
                    role="radio"
                    aria-checked={on}
                    onPress={() => {
                      if (r.key === 'other' && reason !== 'other') trackOther(person ? 'person_reason' : 'report_reason', 'click');
                      setReason(r.key);
                      setError(null);
                    }}
                    style={(s: Hover) => [styles.option, i > 0 && styles.optionLine, on && styles.optionOn, !on && s.hovered && { backgroundColor: ink(0.03) }]}>
                    <View className="w-9 h-9 rounded-[10px] items-center justify-center" style={{ backgroundColor: on ? colors.card : ink(0.05) }}>
                      <Icon size={18} color={on ? colors.lost : colors.textSoft} />
                    </View>
                    <View className="flex-1 gap-px">
                      <Text className="text-[15px] font-strong text-text">{t(r.label)}</Text>
                      <Text className="text-[13px] leading-[18px] font-body text-muted">{t(r.hint)}</Text>
                    </View>
                    <View style={[styles.radio, on && styles.radioOn]}>{on && <View style={styles.radioDot} />}</View>
                  </Pressable>
                );
              })}
            </View>

            <Field
              label={needsText ? t('Çfarë nuk shkon?') : t('Detaje për ekipin (opsionale)')}
              placeholder={person ? t('p.sh. Tha se e ka sendin, por kërkon 30€ para se të takohemi.') : t('p.sh. Më kërkoi 50€ para se të ma kthejë.')}
              value={comment}
              onChangeText={setComment}
              multiline
              maxLength={500}
            />

            {/* evidence: the reporter's own chat about this post */}
            {!!chatId && (
              <Pressable role="checkbox" aria-checked={share} onPress={() => setShare((v) => !v)} style={(s: Hover) => [styles.share, share && styles.shareOn, !share && s.hovered && { backgroundColor: ink(0.03) }]}>
                <View style={[styles.box, share && styles.boxOn]}>{share && <Check size={14} color={colors.onPrimary} strokeWidth={3} />}</View>
                <View className="flex-1 gap-0.5">
                  <Text className="text-[15px] font-strong text-text">{person ? t('Ndaj këtë bisedë me ekipin') : t('Ndaj bisedën time për këtë postim me ekipin')}</Text>
                  <Text className="text-[13px] leading-[18px] font-body text-muted">{t('Vetëm adminët e lexojnë, për ta kontrolluar raportin. Pa këtë, bisedat mbeten private.')}</Text>
                </View>
              </Pressable>
            )}

            {error && <Text className="text-[14px] font-body text-lost">{error}</Text>}
          </ScrollView>

          <View className="flex-row gap-2.5 px-6 pt-4 pb-6">
            <Button label={t('Anulo')} variant="secondary" onPress={onClose} style={{ flex: 1 }} />
            <Button label={t('Dërgo raportin')} variant="danger" onPress={send} disabled={!ready} loading={busy} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: ink(0.42),
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(6px)' } as object) : null),
  } as object,
  card: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '100%',
    borderRadius: 24,
    backgroundColor: colors.card,
    boxShadow: '0 2px 4px rgba(43,47,54,0.06), 0 30px 60px -20px rgba(43,47,54,0.45)',
  } as object,
  close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginTop: -2, marginRight: -6 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11, backgroundColor: colors.card },
  optionLine: { borderTopWidth: 1, borderTopColor: ink(0.07) },
  optionOn: { backgroundColor: colors.lostBg },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: ink(0.25), alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.lost },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.lost },
  share: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: ink(0.1) },
  shareOn: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  box: { width: 22, height: 22, borderRadius: 7, borderWidth: 2, borderColor: ink(0.3), alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
});
