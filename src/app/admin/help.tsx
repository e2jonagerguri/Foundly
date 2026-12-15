import { CheckCheck, LifeBuoy, RotateCcw, Send } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { AdminPage, EmptyState, Tabs } from '@/components/admin-ui';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { useQuery } from '@/hooks/use-query';
import { adminSupportRequests, answerSupportRequest, setSupportStatus } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { t, useT } from '@/lib/i18n';
import { notify } from '@/lib/notify';
import type { SupportRequest } from '@/lib/types';
import { colors, font, ink, panel } from '@/theme';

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
        <View style={styles.card}>
          <EmptyState icon={<LifeBuoy size={22} color={colors.lost} />} title={t('Kërkesat nuk u ngarkuan')} text={error} />
        </View>
      )}
      {data && shown.length === 0 && (
        <View style={styles.card}>
          <EmptyState
            icon={<LifeBuoy size={22} color={colors.primary} />}
            title={tab === 'open' ? t('Asnjë kërkesë e hapur') : t('Asgjë këtu ende')}
            text={tab === 'open' ? t('Kur dikush i shkruan ekipit nga faqja e ndihmës, kërkesa del këtu.') : undefined}
          />
        </View>
      )}
      {shown.map((r) => (
        <RequestCard key={r.id} r={r} onDone={reload} />
      ))}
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
    <View style={styles.card}>
      <View style={styles.head}>
        <Avatar name={r.user?.full_name || '?'} size={40} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.name}>{r.user?.full_name || t('një përdorues')}</Text>
          <Text style={styles.muted}>{timeAgo(r.created_at)}</Text>
        </View>
        <Text style={[styles.topic, topic.urgent && styles.topicUrgent]}>{t(topic.label)}</Text>
      </View>
      <Text style={styles.message}>{r.message}</Text>

      {r.status === 'closed' ? (
        <>
          {!!r.admin_reply && <Reply text={r.admin_reply} at={r.answered_at} />}
          <View style={styles.actions}>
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
            style={styles.input}
          />
          <View style={styles.actions}>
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
    <View style={styles.reply}>
      <Text style={styles.replyWho}>
        {t('Ekipi i Foundly')}
        {at ? ` · ${timeAgo(at)}` : ''}
      </Text>
      <Text style={styles.message}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...panel, borderRadius: 20, padding: 20, gap: 14, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  name: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  muted: { fontSize: 13, fontFamily: font.regular, color: colors.muted },
  topic: { fontSize: 12, fontFamily: font.medium, color: colors.textSoft, backgroundColor: colors.sunken, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, overflow: 'hidden' },
  topicUrgent: { color: colors.lost, backgroundColor: colors.lostBg },
  message: { fontSize: 15, lineHeight: 22, fontFamily: font.regular, color: colors.text },
  reply: { gap: 4, padding: 12, borderRadius: 12, backgroundColor: colors.primaryLight, borderLeftWidth: 3, borderLeftColor: colors.primary },
  replyWho: { fontSize: 12, fontFamily: font.medium, color: colors.primary },
  input: {
    minHeight: 90,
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
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' },
});
