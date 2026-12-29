import { Flag } from 'lucide-react-native';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Dialog } from '@/components/dialog';
import { Chip, Field } from '@/components/form';
import { reportItem } from '@/lib/api';
import { t } from '@/lib/i18n';
import { notify } from '@/lib/notify';
import { colors } from '@/theme';

/** Why a post is reported. The key is stored; the label is shown (in the reader's language). */
export const REPORT_REASONS = [
  { key: 'money', label: 'Kërkon para' },
  { key: 'fake', label: 'Postim i rremë ose mashtrim' },
  { key: 'personal', label: 'Shfaq të dhëna personale' },
  { key: 'offensive', label: 'Përmbajtje fyese' },
  { key: 'duplicate', label: 'Postim i dyfishtë' },
  { key: 'other', label: 'Tjetër' },
] as const;

/** The reason as text, for reports saved with a key or (older ones) with plain text. */
export function reportReasonLabel(reason: string) {
  const r = REPORT_REASONS.find((x) => x.key === reason);
  return r ? t(r.label) : reason === 'Raportuar nga përdoruesi' ? t('Pa arsye (raport i vjetër)') : reason;
}

/** Report a post: pick why, optionally add details ("Tjetër" needs them). */
export function ReportDialog({ itemId, reporterId, onClose }: { itemId: number; reporterId: string; onClose: () => void }) {
  const [reason, setReason] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const needsText = reason === 'other';
  const ready = !!reason && (!needsText || comment.trim().length >= 5);

  async function send() {
    if (!reason) return setError(t('Zgjidh arsyen.'));
    if (needsText && comment.trim().length < 5) return setError(t('Shkruaj shkurt çfarë nuk shkon.'));
    setBusy(true);
    setError(null);
    try {
      await reportItem(itemId, reporterId, reason, comment.trim() || undefined);
      notify(t('Faleminderit'), t('Ekipi do ta shqyrtojë raportimin.'));
      onClose();
    } catch (e) {
      const msg = (e as Error).message;
      setError(/duplicate|unique|23505|tashmë/i.test(msg) ? t('E ke raportuar tashmë këtë postim. Ekipi po e shqyrton.') : msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      visual={
        <View className="w-14 h-14 rounded-[28px] items-center justify-center bg-lost-bg">
          <Flag size={24} color={colors.lost} />
        </View>
      }
      title={t('Pse po e raporton?')}
      primary={{ label: t('Dërgo raportin'), onPress: send, danger: true, disabled: !ready, loading: busy }}
      secondary={{ label: t('Anulo'), onPress: onClose }}
      onDismiss={onClose}>
      <View role="radiogroup" aria-label={t('Arsyeja')} className="flex-row flex-wrap gap-2 justify-center">
        {REPORT_REASONS.map((r) => (
          <Chip key={r.key} label={t(r.label)} selected={reason === r.key} onPress={() => setReason(r.key)} />
        ))}
      </View>
      <Field
        label={needsText ? t('Çfarë nuk shkon?') : t('Detaje për ekipin (opsionale)')}
        placeholder={t('p.sh. Më kërkoi 50€ para se të ma kthejë.')}
        value={comment}
        onChangeText={setComment}
        multiline
        maxLength={500}
      />
      {error && <Text className="text-[14px] font-body text-lost text-center">{error}</Text>}
    </Dialog>
  );
}
