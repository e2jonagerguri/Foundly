import { router } from 'expo-router';
import { Archive, Pencil, RotateCcw, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Dialog } from '@/components/dialog';
import { StatusTag } from '@/components/tag';
import { closeItem, deleteItem, markReturned, reopenItem } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { confirm, notify } from '@/lib/notify';
import type { Item } from '@/lib/types';
import { colors } from '@/theme';

/**
 * What the owner can do with their own post: edit, close (solved / not needed), reopen, delete.
 * `panel` is the box on the post's page; `compact` is the row under a card in "Postimet e mia".
 */
export function OwnerActions({ item, variant = 'panel', onChanged, onDeleted }: { item: Item; variant?: 'panel' | 'compact'; onChanged?: () => void; onDeleted?: () => void }) {
  const t = useT();
  const admin = useAuth().profile?.role === 'admin'; // an admin's own edits go live straight away
  const [closing, setClosing] = useState(false);
  const [busy, setBusy] = useState(false);
  const lost = item.kind === 'lost';
  const open = item.status === 'approved';
  const shut = item.status === 'returned' || item.status === 'closed';

  async function run(action: () => Promise<void>, done: string) {
    setBusy(true);
    try {
      await action();
      notify(done, undefined, 'success');
      onChanged?.();
    } catch (e) {
      notify(t('Veprimi dështoi'), (e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  }

  const askDelete = () =>
    confirm(t('Fshi postimin përgjithmonë?'), t('Fshihet bashkë me fotot dhe bisedat për të. Kjo nuk kthehet mbrapsht.'), async () => {
      try {
        await deleteItem(item.id);
        notify(t('Postimi u fshi'), undefined, 'success');
        onDeleted?.();
      } catch (e) {
        notify(t('Veprimi dështoi'), (e as Error).message, 'error');
      }
    }, t('Fshi përgjithmonë'));

  const compact = variant === 'compact';
  const buttons = (
    <View style={[styles.buttons, compact && styles.buttonsCompact]}>
      {!shut && (
        <Button small variant="secondary" icon={<Pencil size={15} color={colors.text} />} label={t('Ndrysho')} disabled={busy} onPress={() => router.push(`/edit/${item.id}`)} />
      )}
      {open && <Button small variant="secondary" icon={<Archive size={15} color={colors.text} />} label={t('Mbyll')} disabled={busy} onPress={() => setClosing(true)} />}
      {shut && (
        <Button small variant="secondary" icon={<RotateCcw size={15} color={colors.text} />} label={t('Rihap')} loading={busy} onPress={() => run(() => reopenItem(item.id), t('Postimi u rihap'))} />
      )}
      <Button small variant="dangerOutline" icon={<Trash2 size={15} color={colors.lost} />} label={t('Fshi')} disabled={busy} onPress={askDelete} />
    </View>
  );

  const statusText: Record<Item['status'], string> = {
    pending: t('Pret miratimin e një admini.'),
    approved: admin ? t('Publik. Ndryshimet e tua dalin menjëherë.') : t('Publik. Nëse e ndryshon, kontrollohet sërish para se të duket.'),
    rejected: t('Nuk u miratua. Ndryshoje dhe dërgohet sërish për miratim.'),
    returned: lost ? t('Shënuar si i marrë. Nuk shfaqet më te postimet aktive.') : t('Shënuar si i kthyer. Nuk shfaqet më te postimet aktive.'),
    closed: t('E mbylle. Nuk e sheh askush tjetër derisa ta rihapësh.'),
  };

  return (
    <>
      {compact ? (
        buttons
      ) : (
        <View className="gap-2.5 p-4 rounded-[16px] border border-ink-8 bg-card" role="region" aria-label={t('Postimi yt')}>
          <View className="flex-row items-center gap-2.5">
            <Text className="text-[15px] font-strong text-text">{t('Postimi yt')}</Text>
            <StatusTag status={item.status} />
          </View>
          <Text className="text-[13.5px] leading-[19px] font-body text-muted">{statusText[item.status]}</Text>
          {buttons}
        </View>
      )}
      {closing && (
        <Dialog
          visual={
            <View className="w-16 h-16 rounded-[20px] items-center justify-center bg-primary-light">
              <Archive size={28} color={colors.primary} />
            </View>
          }
          title={t('Mbyll postimin?')}
          primary={{
            label: lost ? t('E mora sendin') : t('Sendi u kthye'),
            onPress: () => {
              setClosing(false);
              run(() => markReturned(item.id), lost ? t('Sa mirë që e more sendin!') : t('Faleminderit që e ktheve sendin!'));
            },
          }}
          secondary={{
            label: t('Nuk më duhet më'),
            onPress: () => {
              setClosing(false);
              run(() => closeItem(item.id), t('Postimi u mbyll'));
            },
          }}
          onDismiss={() => setClosing(false)}>
          {t('Postimi del nga lista e të tjerëve. Mund ta rihapësh kur të duash.')}
        </Dialog>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  buttonsCompact: { marginTop: 0, paddingTop: 10 },
});
