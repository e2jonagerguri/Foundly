import { router } from 'expo-router';
import { Ban, Check, EyeOff, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AdminPage, EmptyState, ItemThumb, Panel, Row, Tabs, TrashButton } from '@/components/admin-ui';
import { Button } from '@/components/button';
import { KindTag, Pill, StatusTag } from '@/components/tag';
import { useQuery } from '@/hooks/use-query';
import { closeReportsForItem, deleteItem, listReports, setBlocked, setItemStatus } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { confirm, notify } from '@/lib/notify';
import type { Report } from '@/lib/types';
import { colors, font, ink, panel } from '@/theme';
import { t } from '@/lib/i18n';

type Tab = 'open' | 'closed';

/** Open reports are grouped per post, so two people reporting the same thing is one decision. */
export default function AdminReports() {
  const open = useQuery('reports', () => listReports('open'));
  const closed = useQuery('reports-closed', () => listReports('closed'));
  const [tab, setTab] = useState<Tab>('open');

  const groups = new Map<number, Report[]>();
  open.data?.forEach((r) => groups.set(r.item_id, [...(groups.get(r.item_id) ?? []), r]));
  const posts = [...groups.values()].sort((a, b) => b.length - a.length || b[0].created_at.localeCompare(a[0].created_at));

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
          ? posts.length === 1 ? t('{n} raportime të hapura për 1 postim.', { n: open.data?.length ?? 0 }) : t('{n} raportime të hapura për {m} postime.', { n: open.data?.length ?? 0, m: posts.length })
          : t('Përdoruesit raportojnë postime që kërkojnë para, janë të rreme ose fyese.')
      }>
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
            <View style={styles.card}>
              <EmptyState
                icon={<ShieldCheck size={22} color={colors.primary} />}
                title={t('Asgjë për të shqyrtuar')}
                text={t('Kur dikush raporton një postim, e sheh këtu bashkë me arsyen, dhe vendos: mbyll raportin, hiq postimin ose blloko postuesin.')}
              />
            </View>
          )}
          {posts.map((list) => {
            const it = list[0].item;
            const itemId = list[0].item_id;
            const ownerId = it?.owner_id;
            return (
              <View key={itemId} style={styles.card}>
                <Row onPress={() => router.push(`/item/${itemId}`)}>
                  {it ? <ItemThumb kind={it.kind} photos={it.photos} category={it.category} size={52} /> : <View style={styles.gone} />}
                  <View style={styles.info}>
                    <View style={styles.titleRow}>
                      <Text style={styles.title}>{it?.title ?? t('Postim i fshirë')}</Text>
                      {it && <KindTag kind={it.kind} />}
                      {it?.status && (it.status === 'rejected' ? <Pill label={t('Jo publik')} bg={colors.lostBg} color={colors.lost} /> : <StatusTag status={it.status} />)}
                    </View>
                    <Text style={styles.muted}>
                      {t('{n} raportime · i fundit {time}', { n: list.length, time: timeAgo(list[0].created_at) })}
                    </Text>
                  </View>
                </Row>

                <View style={styles.reasons}>
                  {list.map((r) => (
                    <View key={r.id} style={styles.reason}>
                      <View style={styles.dot} />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.reasonTitle}>{r.reason}</Text>
                        {!!r.comment && <Text style={styles.comment}>“{r.comment}”</Text>}
                        <Text style={styles.muted}>
                          {t('nga {name}', { name: r.reporter?.full_name ?? t('një përdorues') })} · {timeAgo(r.created_at)}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>

                <View style={styles.actions}>
                  <Button small variant="secondary" icon={<Check size={15} color={colors.text} />} label={t('Mbyll pa veprim')} onPress={() => run(() => closeReportsForItem(itemId), t('Raportimet u mbyllën'))} />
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
                            await closeReportsForItem(itemId);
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
                            await closeReportsForItem(itemId);
                          }, t('Postuesi u bllokua'), () => setBlocked(ownerId, false)), t('Blloko'))
                      }
                    />
                  )}
                  <View style={{ flex: 1 }} />
                  <TrashButton
                    onPress={() =>
                      confirm(t('Fshi postimin përgjithmonë?'), t('Fshihet bashkë me fotot, bisedat dhe raportimet. Kjo nuk kthehet mbrapsht.'), () => run(() => deleteItem(itemId), 'Postimi u fshi'), t('Fshi përgjithmonë'))
                    }
                  />
                </View>
              </View>
            );
          })}
        </>
      )}

      {tab === 'closed' && (
        <Panel title={t('Historiku')}>
          {closed.data?.length === 0 && <EmptyState icon={<Check size={22} color={colors.primary} />} title={t('Ende asnjë raportim i mbyllur')} />}
          {closed.data?.map((r) => (
            <Row key={r.id} onPress={r.item ? () => router.push(`/item/${r.item_id}`) : undefined}>
              <View style={styles.info}>
                <Text style={styles.reasonTitle}>{r.reason}</Text>
                <Text style={styles.muted}>
                  “{r.item?.title ?? t('Postim i fshirë')}” · {t('nga {name}', { name: r.reporter?.full_name ?? t('një përdorues') })} · {timeAgo(r.created_at)}
                </Text>
              </View>
              {r.item?.status ? r.item.status === 'rejected' ? <Pill label={t('Jo publik')} bg={colors.lostBg} color={colors.lost} /> : <StatusTag status={r.item.status} /> : <Pill label={t('Fshirë')} bg={colors.bg} color={colors.muted} />}
            </Row>
          ))}
        </Panel>
      )}
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  card: { ...panel, overflow: 'hidden' },
  gone: { width: 52, height: 52, borderRadius: 12, backgroundColor: colors.bg },
  info: { flex: 1, minWidth: 200, gap: 4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  title: { fontSize: 16, fontFamily: font.medium, color: colors.text },
  muted: { fontFamily: font.regular, fontSize: 13, color: colors.muted },
  reasons: { gap: 14, paddingHorizontal: 20, paddingVertical: 16, backgroundColor: colors.surfaceHover, borderTopWidth: 1, borderTopColor: ink(0.06) },
  reason: { flexDirection: 'row', gap: 12 },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 7, backgroundColor: colors.lost },
  reasonTitle: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  comment: { fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: colors.text },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 14, borderTopWidth: 1, borderTopColor: ink(0.06) },
});
