import { CheckCheck, LifeBuoy, RotateCcw, Send } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { AdminPage, EmptyState, Tabs } from '@/components/admin-ui';
import { Avatar } from '@/components/avatar';
import { Pager, usePaged } from '@/components/pager';
import { Button } from '@/components/button';
import { useQuery } from '@/hooks/use-query';
import { adminSupportRequests, answerSupportRequest, setSupportStatus } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { t, useT } from '@/lib/i18n';
import { notify } from '@/lib/notify';
import type { SupportRequest } from '@/lib/types';
import { colors, font, panel } from '@/theme';

type Tab = 'open' | 'answered' | 'closed';
const TOPIC: Record<SupportRequest['topic'], { label: string; urgent?: boolean }> = {
  money: { label: 'Dikush kërkon para', urgent: true },
  post: { label: 'Problem me një postim' },
  account: { label: 'Llogaria ime' },
  other: { label: 'Tjetër' },
};

/** Help requests from users: read, answer (the answer shows in their Help page) and close. */
export default function AdminHelp() {
  useT();
  const { data, error, reload } = useQuery('admin-support', adminSupportRequests);
  const [tab, setTab] = useState<Tab>('open');
  const all = data ?? [];
  const shown = all.filter((r) => r.status === tab).sort((a, b) => (tab === 'open' ? a.created_at.localeCompare(b.created_at) : b.created_at.localeCompare(a.created_at)));
  const paged = usePaged(shown, 10, tab);
  const count = (s: Tab) => all.filter((r) => r.status === s).length;

  return (
    <AdminPage title={t('Ndihma')} subtitle={t('Kërkesat e përdoruesve për ekipin. Përgjigjja jote u shfaqet te faqja “Siguria dhe ndihma”.')}>
      <Tabs
        label={t('Gjendja')}
        value={tab}
        onChange={setTab}
        tabs={[
          { key: 'open', label: t('Të hapura'), count: count('open') },
          { key: 'answered', label: t('U përgjigj'), count: count('answered') },
          { key: 'closed', label: t('Mbyllur'), count: count('closed') },
        ]}
      />
      {error && (
        <View className="rounded-[20px] p-5 gap-3.5 overflow-hidden" style={styles.card}>
          <EmptyState icon={<LifeBuoy size={22} color={colors.lost} />} title={t('Kërkesat nuk u ngarkuan')} text={error} />
        </View>
      )}
      {data && shown.length === 0 && (
        <View className="rounded-[20px] p-5 gap-3.5 overflow-hidden" style={styles.card}>
          <EmptyState
            icon={<LifeBuoy size={22} color={colors.primary} />}
            title={tab === 'open' ? t('Asnjë kërkesë e hapur') : t('Asgjë këtu ende')}
            text={tab === 'open' ? t('Kur dikush i shkruan ekipit nga faqja e ndihmës, kërkesa del këtu.') : undefined}
          />
        </View>
      )}
      {paged.items.map((r) => (
        <RequestCard key={r.id} r={r} onDone={reload} />
      ))}
      <Pager page={paged.page} total={paged.total} size={paged.size} onChange={paged.setPage} />
    </AdminPage>
  );
}

function RequestCard({ r, onDone }: { r: SupportRequest; onDone: () => void }) {
  const [reply, setReply] = useState(r.admin_reply ?? '');
  const [busy, setBusy] = useState(false);
  const topic = TOPIC[r.topic];

  async function run(action: () => Promise<void>, done: string) {
    setBusy(true);
    try {
      await action();
      onDone();
      notify(done, undefined, 'success');
    } catch (e) {
      notify(t('Veprimi dështoi'), (e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View className="rounded-[20px] p-5 gap-3.5 overflow-hidden" style={styles.card}>
      <View className="flex-row items-center gap-3 flex-wrap">
        <Avatar name={r.user?.full_name || '?'} size={40} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text className="text-[15px] font-strong text-text">{r.user?.full_name || t('një përdorues')}</Text>
          <Text className="text-[13px] font-body text-muted">{timeAgo(r.created_at)}</Text>
        </View>
        <Text style={[styles.topic, topic.urgent && styles.topicUrgent]}>{t(topic.label)}</Text>
      </View>
      <Text className="text-[15px] leading-[22px] font-body text-text">{r.message}</Text>

      {r.status === 'closed' ? (
        <>
          {!!r.admin_reply && <Reply text={r.admin_reply} at={r.answered_at} />}
          <View className="flex-row justify-end gap-2 flex-wrap">
            <Button small variant="secondary" icon={<RotateCcw size={15} color={colors.text} />} label={t('Rihape')} loading={busy} onPress={() => run(() => setSupportStatus(r.id, 'open'), t('Kërkesa u rihap'))} />
          </View>
        </>
      ) : (
        <>
          {r.status === 'answered' && !!r.admin_reply && <Reply text={r.admin_reply} at={r.answered_at} />}
          <TextInput
            value={reply}
            onChangeText={setReply}
            multiline
            maxLength={2000}
            placeholder={t('Shkruaj përgjigjen për përdoruesin…')}
            placeholderTextColor={colors.muted}
            aria-label={t('Përgjigjja')}
            className="min-h-[90px] p-3.5 rounded-[14px] border border-ink-14 bg-card text-[15px] leading-[21px] font-body text-text" style={styles.input}
          />
          <View className="flex-row justify-end gap-2 flex-wrap">
            <Button
              small
              variant="secondary"
              icon={<CheckCheck size={15} color={colors.text} />}
              label={t('Mbyll')}
              disabled={busy}
              onPress={() => run(() => setSupportStatus(r.id, 'closed'), t('Kërkesa u mbyll'))}
            />
            <Button
              small
              icon={<Send size={15} color={colors.onPrimary} />}
              label={r.status === 'answered' ? t('Përditëso përgjigjen') : t('Dërgo përgjigjen')}
              loading={busy}
              disabled={!reply.trim() || reply.trim() === (r.admin_reply ?? '')}
              onPress={() => run(() => answerSupportRequest(r.id, reply), t('Përgjigjja u dërgua'))}
            />
          </View>
        </>
      )}
    </View>
  );
}

function Reply({ text, at }: { text: string; at: string | null }) {
  return (
    <View className="gap-1 p-3 rounded-[12px] bg-primary-light border-l-[3px] border-l-primary">
      <Text className="text-[12px] font-strong text-primary">
        {t('Ekipi i GjejSendin')}
        {at ? ` · ${timeAgo(at)}` : ''}
      </Text>
      <Text className="text-[15px] leading-[22px] font-body text-text">{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...panel },
  topic: { fontSize: 12, fontFamily: font.medium, color: colors.textSoft, backgroundColor: colors.sunken, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, overflow: 'hidden' },
  topicUrgent: { color: colors.lost, backgroundColor: colors.lostBg },
  input: { textAlignVertical: 'top', outlineStyle: 'none' } as object,
});
