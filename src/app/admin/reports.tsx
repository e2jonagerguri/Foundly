import { router } from 'expo-router';
import { Ban, Check, ExternalLink, EyeOff, MessagesSquare, ShieldCheck, UserX, X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AdminPage, EmptyState, ItemThumb, Panel, Row, Tabs, TrashButton } from '@/components/admin-ui';
import { Pager, usePaged } from '@/components/pager';
import { Button } from '@/components/button';
import { KindTag, Pill, StatusTag } from '@/components/tag';
import { useQuery } from '@/hooks/use-query';
import { adminPosterHistory, adminReportChat, closeReports, deleteItem, listReports, setBlocked, setItemStatus } from '@/lib/api';
import { formatDate, timeAgo } from '@/lib/format';
import { confirm, notify } from '@/lib/notify';
import type { Report } from '@/lib/types';
import { colors, ink, panel } from '@/theme';
import { reportReasonLabel } from '@/components/report-dialog';
import { t } from '@/lib/i18n';

type Tab = 'open' | 'closed';

/**
 * Open reports are grouped: per post (reports about the post), and per person reported in a chat,
 * so two people reporting the same thing is one decision.
 */
export default function AdminReports() {
  const open = useQuery('reports', () => listReports('open'));
  const closed = useQuery('reports-closed', () => listReports('closed'));
  const [tab, setTab] = useState<Tab>('open');
  const [evidence, setEvidence] = useState<Report | null>(null);

  const groups = new Map<string, Report[]>();
  const keyOf = (r: Report) => (r.reported_user_id ? `p:${r.item_id}:${r.reported_user_id}` : `i:${r.item_id}`);
  open.data?.forEach((r) => groups.set(keyOf(r), [...(groups.get(keyOf(r)) ?? []), r]));
  const posts = [...groups.values()].sort((a, b) => b.length - a.length || b[0].created_at.localeCompare(a[0].created_at));
  const openPaged = usePaged(posts, 10, 'open');
  const closedPaged = usePaged(closed.data, 20, 'closed');

  async function run(action: () => Promise<void>, done: string, undo?: () => Promise<void>) {
    try {
      await action();
      open.reload();
      closed.reload();
      notify(done, undefined, 'success', undo ? { label: t('Zhbëj'), onPress: () => run(undo, t('U zhbë')) } : undefined);
    } catch (e) {
      notify(t('Veprimi dështoi'), (e as Error).message, 'error');
    }
  }

  return (
    <AdminPage
      title={t('Raportimet')}
      subtitle={
        posts.length
          ? (open.data?.length ?? 0) === 1 ? t('1 raportim i hapur.') : t('{n} raportime të hapura.', { n: open.data?.length ?? 0 })
          : t('Përdoruesit raportojnë postime, ose personat në biseda që kërkojnë para, mashtrojnë ose fyejnë.')
      }>
      {evidence && <ChatEvidence report={evidence} onClose={() => setEvidence(null)} />}
      <Tabs
        label={t('Raportimet')}
        value={tab}
        onChange={setTab}
        tabs={[
          { key: 'open', label: t('Të hapura'), count: open.data?.length },
          { key: 'closed', label: t('Të mbyllura'), count: closed.data?.length },
        ]}
      />

      {tab === 'open' && (
        <>
          {open.data && posts.length === 0 && (
            <View className="overflow-hidden" style={styles.card}>
              <EmptyState
                icon={<ShieldCheck size={22} color={colors.primary} />}
                title={t('Asgjë për të shqyrtuar')}
                text={t('Kur dikush raporton një postim, e sheh këtu bashkë me arsyen, dhe vendos: mbyll raportin, hiq postimin ose blloko postuesin.')}
              />
            </View>
          )}
          {openPaged.items.map((list) => {
            const it = list[0].item;
            const itemId = list[0].item_id;
            const ownerId = it?.owner_id;
            const personId = list[0].reported_user_id ?? null;
            const ids = list.map((x) => x.id);
            if (personId) return <PersonGroup key={keyOf(list[0])} list={list} personId={personId} onEvidence={setEvidence} run={run} />;
            return (
              <View key={keyOf(list[0])} className="overflow-hidden" style={styles.card}>
                <Row onPress={() => router.push(`/item/${itemId}`)}>
                  {it ? <ItemThumb kind={it.kind} photos={it.photos} category={it.category} size={52} /> : <View className="w-[52px] h-[52px] rounded-[12px] bg-bg" />}
                  <View className="flex-1 min-w-[200px] gap-1">
                    <View className="flex-row items-center gap-2 flex-wrap">
                      <Text className="text-[16px] font-strong text-text">{it?.title ?? t('Postim i fshirë')}</Text>
                      {it && <KindTag kind={it.kind} />}
                      {it?.status && (it.status === 'rejected' ? <Pill label={t('Jo publik')} bg={colors.lostBg} color={colors.lost} /> : <StatusTag status={it.status} />)}
                    </View>
                    <Text className="font-body text-[13px] text-muted">
                      {list.length === 1 ? t('1 raportim · {time}', { time: timeAgo(list[0].created_at) }) : t('{n} raportime · i fundit {time}', { n: list.length, time: timeAgo(list[0].created_at) })}
                    </Text>
                  </View>
                </Row>

                {!!ownerId && <PosterRecord userId={ownerId} label={t('Postuesi')} current={list.length} />}

                <View className="gap-3.5 px-5 py-4 bg-surface-hover border-t border-t-ink-6">
                  {list.map((r) => (
                    <ReportLine key={r.id} r={r} onEvidence={setEvidence} />
                  ))}
                </View>

                <View className="flex-row flex-wrap items-center gap-2 px-5 py-3.5 border-t border-t-ink-6">
                  <Button small variant="secondary" icon={<ExternalLink size={15} color={colors.text} />} label={t('Hap postimin')} onPress={() => router.push(`/item/${itemId}`)} />
                  <Button small variant="secondary" icon={<Check size={15} color={colors.text} />} label={t('Mbyll pa veprim')} onPress={() => run(() => closeReports(ids), t('Raportimet u mbyllën'))} />
                  {it?.status === 'approved' && (
                    <Button
                      small
                      variant="secondary"
                      icon={<EyeOff size={15} color={colors.text} />}
                      label={t('Hiq nga publiku')}
                      onPress={() =>
                        confirm(t('Hiq postimin nga publiku?'), t('“{title}” nuk do të duket më te postimet. Raportimet mbyllen. Mund ta rikthesh nga faqja Postimet.', { title: it.title }), () =>
                          run(async () => {
                            await setItemStatus(itemId, 'rejected');
                            await closeReports(ids);
                          }, t('Postimi u hoq nga publiku'), () => setItemStatus(itemId, 'approved')), t('Hiq nga publiku'))
                      }
                    />
                  )}
                  {!!ownerId && (
                    <Button
                      small
                      variant="dangerOutline"
                      icon={<Ban size={15} color={colors.lost} />}
                      label={t('Blloko postuesin')}
                      onPress={() =>
                        confirm(t('Blloko postuesin?'), t('Nuk mund të postojë, as të shkruajë mesazhe, derisa ta zhbllokosh te Përdoruesit. Postimi hiqet nga publiku.'), () =>
                          run(async () => {
                            await setBlocked(ownerId, true);
                            if (it?.status === 'approved' || it?.status === 'pending') await setItemStatus(itemId, 'rejected');
                            await closeReports(ids);
                          }, t('Postuesi u bllokua'), () => setBlocked(ownerId, false)), t('Blloko'))
                      }
                    />
                  )}
                  <View style={{ flex: 1 }} />
                  <TrashButton
                    onPress={() =>
                      confirm(t('Fshi postimin përgjithmonë?'), t('Fshihet bashkë me fotot, bisedat dhe raportimet. Kjo nuk kthehet mbrapsht.'), () => run(() => deleteItem(itemId), t('Postimi u fshi')), t('Fshi përgjithmonë'))
                    }
                  />
                </View>
              </View>
            );
          })}
          <Pager page={openPaged.page} total={openPaged.total} size={openPaged.size} onChange={openPaged.setPage} />
        </>
      )}

      {tab === 'closed' && (
        <Panel title={t('Historiku')}>
          {closed.data?.length === 0 && <EmptyState icon={<Check size={22} color={colors.primary} />} title={t('Ende asnjë raportim i mbyllur')} />}
          {closedPaged.items.map((r) => (
            <Row key={r.id} onPress={r.item ? () => router.push(`/item/${r.item_id}`) : undefined}>
              <View className="flex-1 min-w-[200px] gap-1">
                <Text className="text-[15px] font-strong text-text">{reportReasonLabel(r.reason)}</Text>
                <Text className="font-body text-[13px] text-muted">
                  “{r.item?.title ?? t('Postim i fshirë')}” · {t('nga {name}', { name: r.reporter?.full_name ?? t('një përdorues') })} · {timeAgo(r.created_at)}
                </Text>
              </View>
              {r.item?.status ? r.item.status === 'rejected' ? <Pill label={t('Jo publik')} bg={colors.lostBg} color={colors.lost} /> : <StatusTag status={r.item.status} /> : <Pill label={t('Fshirë')} bg={colors.bg} color={colors.muted} />}
            </Row>
          ))}
        </Panel>
      )}
      {tab === 'closed' && <Pager page={closedPaged.page} total={closedPaged.total} size={closedPaged.size} onChange={closedPaged.setPage} />}
    </AdminPage>
  );
}

type Run = (action: () => Promise<void>, done: string, undo?: () => Promise<void>) => Promise<void>;

/** Reports about one person in a chat (not about the post): who, their record, the reports, and what to do. */
function PersonGroup({ list, personId, onEvidence, run }: { list: Report[]; personId: string; onEvidence: (r: Report) => void; run: Run }) {
  const it = list[0].item;
  const itemId = list[0].item_id;
  const ids = list.map((x) => x.id);
  const name = list[0].reported?.full_name ?? t('një përdorues');
  return (
    <View className="overflow-hidden" style={styles.card}>
      <View className="flex-row items-center gap-3.5 px-5 py-4">
        <View className="w-[52px] h-[52px] rounded-[12px] items-center justify-center bg-lost-bg">
          <UserX size={22} color={colors.lost} />
        </View>
        <View className="flex-1 min-w-[200px] gap-1">
          <View className="flex-row flex-wrap items-center gap-2">
            <Text className="text-[16px] font-strong text-text">{name}</Text>
            <Pill label={t('Person në bisedë')} bg={colors.lostBg} color={colors.lost} />
          </View>
          <Text className="font-body text-[13px] text-muted" numberOfLines={1}>
            {t('Bisedë për “{title}”', { title: it?.title ?? t('Postim i fshirë') })} · {list.length === 1 ? t('1 raportim · {time}', { time: timeAgo(list[0].created_at) }) : t('{n} raportime · i fundit {time}', { n: list.length, time: timeAgo(list[0].created_at) })}
          </Text>
        </View>
      </View>

      <PosterRecord userId={personId} label={t('I raportuari')} person current={list.length} />

      <View className="gap-3.5 px-5 py-4 bg-surface-hover border-t border-t-ink-6">
        {list.map((r) => (
          <ReportLine key={r.id} r={r} onEvidence={onEvidence} />
        ))}
      </View>

      <View className="flex-row flex-wrap items-center gap-2 px-5 py-3.5 border-t border-t-ink-6">
        <Button small variant="secondary" icon={<ExternalLink size={15} color={colors.text} />} label={t('Hap postimin')} onPress={() => router.push(`/item/${itemId}`)} />
        <Button small variant="secondary" icon={<Check size={15} color={colors.text} />} label={t('Mbyll pa veprim')} onPress={() => run(() => closeReports(ids), t('Raportimet u mbyllën'))} />
        <Button
          small
          variant="dangerOutline"
          icon={<Ban size={15} color={colors.lost} />}
          label={t('Blloko këtë person')}
          onPress={() =>
            confirm(t('Blloko {name}?', { name }), t('Nuk mund të postojë, as të shkruajë mesazhe, derisa ta zhbllokosh te Përdoruesit.'), () =>
              run(async () => {
                await setBlocked(personId, true);
                await closeReports(ids);
              }, t('Personi u bllokua'), () => setBlocked(personId, false)), t('Blloko'))
          }
        />
      </View>
    </View>
  );
}

/** One report: reason, details, who sent it, and the shared chat if any. */
function ReportLine({ r, onEvidence }: { r: Report; onEvidence: (r: Report) => void }) {
  return (
    <View className="flex-row gap-3">
      <View className="w-2 h-2 rounded-[4px] mt-[7px] bg-lost" />
      <View style={{ flex: 1, gap: 2 }}>
        <Text className="text-[15px] font-strong text-text">{reportReasonLabel(r.reason)}</Text>
        {!!r.comment && <Text className="text-[14px] leading-[20px] font-body text-text">“{r.comment}”</Text>}
        <Text className="font-body text-[13px] text-muted">
          {t('nga {name}', { name: r.reporter?.full_name ?? t('një përdorues') })} · {timeAgo(r.created_at)}
        </Text>
        {r.share_chat && r.conversation_id ? (
          <Pressable role="button" onPress={() => onEvidence(r)} className="flex-row items-center gap-1.5 self-start mt-1.5 px-3 py-1.5 rounded-[99px] bg-primary-light">
            <MessagesSquare size={14} color={colors.primary} />
            <Text className="text-[13px] font-strong text-primary">{t('Shiko bisedën që ndau')}</Text>
          </Pressable>
        ) : (
          <Text className="font-body text-[12px] text-muted mt-0.5">{t('Biseda nuk u nda')}</Text>
        )}
      </View>
    </View>
  );
}

/** A person's record (the poster, or someone reported in a chat), to judge whether a report is likely right. */
function PosterRecord({ userId, label, person, current }: { userId: string; label: string; person?: boolean; current: number }) {
  const h = useQuery(`poster|${userId}`, () => adminPosterHistory(userId)).data;
  if (!h) return null;
  const asPerson = h.person_reports ?? 0;
  // red = reported more than in this group alone (the totals include the reports shown here)
  const earlierPosts = person ? h.reports > 0 : h.reports > current;
  const earlierChats = person ? asPerson > current : asPerson > 0;
  return (
    <View className="flex-row flex-wrap items-center gap-x-4 gap-y-1.5 px-5 py-3 border-t border-t-ink-6">
      <Text className="text-[13px] font-strong text-text">
        {label}: {h.name}
        {h.blocked ? ` · ${t('i bllokuar')}` : ''}
      </Text>
      <Text className="text-[13px] font-body text-muted">{t('anëtar që nga {date}', { date: formatDate(h.joined).split(',')[0] })}</Text>
      <Text className="text-[13px] font-body text-muted">{h.posts === 1 ? t('1 postim') : t('{n} postime', { n: h.posts })}</Text>
      <Text className="text-[13px] font-body text-muted">{t('{n} të kthyera', { n: h.returned })}</Text>
      {h.hidden > 0 && <Text className="text-[13px] font-body text-muted">{t('{n} të hequra nga publiku', { n: h.hidden })}</Text>}
      {h.reports > 0 && (
        <Text className={earlierPosts ? 'text-[13px] font-strong text-lost' : 'text-[13px] font-body text-muted'}>
          {h.reported_posts === 1 ? t('{n} raportime për postimet, për 1 postim', { n: h.reports }) : t('{n} raportime për postimet, për {m} postime', { n: h.reports, m: h.reported_posts })}
        </Text>
      )}
      {asPerson > 0 && (
        <Text className={earlierChats ? 'text-[13px] font-strong text-lost' : 'text-[13px] font-body text-muted'}>
          {asPerson === 1 ? t('1 raportim nga bisedat') : t('{n} raportime nga bisedat', { n: asPerson })}
        </Text>
      )}
      {!earlierPosts && !earlierChats && <Text className="text-[13px] font-body text-muted">{t('Nuk është raportuar më parë')}</Text>}
    </View>
  );
}

/** The chat a reporter shared with their report: read-only, for checking the report. */
function ChatEvidence({ report, onClose }: { report: Report; onClose: () => void }) {
  const q = useQuery(`report-chat|${report.id}`, () => adminReportChat(report.id));
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View role="dialog" aria-modal aria-label={t('Biseda e ndarë')} style={styles.sheet}>
          <View className="flex-row items-start gap-3 px-5 pt-5 pb-3 border-b border-b-ink-6">
            <View className="flex-1 gap-0.5">
              <Text className="text-[18px] font-strong tracking-[-0.3px] text-text">{t('Biseda që ndau {name}', { name: report.reporter?.full_name ?? t('raportuesi') })}</Text>
              <Text className="text-[13px] leading-[18px] font-body text-muted">
                {t('Vetëm për leximin e raportit. Mos e ndaj me askënd.')} · {report.item?.title ?? ''}
              </Text>
            </View>
            <Pressable role="button" aria-label={t('Mbyll')} onPress={onClose} hitSlop={6} style={styles.close}>
              <X size={18} color={colors.textSoft} />
            </Pressable>
          </View>
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ padding: 16, gap: 8 }}>
            {q.error && <Text className="text-[14px] font-body text-lost">{q.error}</Text>}
            {q.data?.length === 0 && <Text className="text-[14px] font-body text-muted text-center py-6">{t('Biseda është bosh.')}</Text>}
            {q.data?.map((m, i) => (
              <View key={i} style={[styles.line, m.from_reporter ? styles.lineReporter : styles.lineOther]}>
                <Text className="text-[12px] font-strong" style={{ color: m.from_reporter ? colors.primary : colors.lost }}>
                  {m.sender_name}
                  {m.from_reporter ? ` · ${t('raportuesi')}` : ` · ${report.reported_user_id ? t('i raportuari') : t('postuesi')}`}
                  {m.kind === 'answers' ? ` · ${t('përgjigjet e verifikimit')}` : ''}
                </Text>
                <Text className="text-[15px] leading-[21px] font-body text-text">{m.body}</Text>
                <Text className="text-[11px] font-body text-muted">{formatDate(m.created_at)}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: ink(0.42), alignItems: 'center', justifyContent: 'center', padding: 16, ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(6px)' } as object) : null) } as object,
  sheet: { width: '100%', maxWidth: 560, maxHeight: '100%', borderRadius: 22, backgroundColor: colors.card, overflow: 'hidden' },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  line: { maxWidth: '86%', gap: 3, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 14 },
  lineReporter: { alignSelf: 'flex-end', backgroundColor: colors.primaryLight },
  lineOther: { alignSelf: 'flex-start', backgroundColor: ink(0.05) },
  card: { ...panel },
});
