import { router, useLocalSearchParams } from 'expo-router';
import { EyeOff, Flag, Inbox, MapPin, RotateCcw, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AdminPage, EmptyState, ItemThumb, Panel, Row, SearchBox, Tabs, TrashButton } from '@/components/admin-ui';
import { Button } from '@/components/button';
import { KindTag, Pill, StatusTag } from '@/components/tag';
import { useLayout } from '@/hooks/use-layout';
import { useQuery } from '@/hooks/use-query';
import { allItems, closeReportsForItem, deleteItem, openReports, setItemStatus } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { confirm, notify } from '@/lib/notify';
import type { Item, ItemKind, ItemStatus } from '@/lib/types';
import { colors, font, ink } from '@/theme';
import { t } from '@/lib/i18n';

type Tab = 'all' | ItemStatus;
const PAGE = 30;

export default function AdminPosts() {
  const { owner, name, status } = useLocalSearchParams<{ owner?: string; name?: string; status?: string }>();
  const items = useQuery('admin-items', allItems);
  const reports = useQuery('reports', openReports);
  const [tab, setTab] = useState<Tab>(() => (['pending', 'approved', 'returned', 'closed', 'rejected'].includes(status ?? '') ? (status as Tab) : 'all'));
  // opened again from a dashboard tile with another status: follow it ("adjust state during render")
  const [seen, setSeen] = useState(status);
  if (status !== seen) {
    setSeen(status);
    if (['pending', 'approved', 'returned', 'closed', 'rejected'].includes(status ?? '')) setTab(status as Tab);
  }
  const [kind, setKind] = useState<'all' | ItemKind>('all');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const { wide } = useLayout();

  const reportCount = new Map<number, number>();
  reports.data?.forEach((r) => reportCount.set(r.item_id, (reportCount.get(r.item_id) ?? 0) + 1));

  const term = q.trim().toLowerCase();
  const base = (items.data ?? [])
    .filter((i) => !owner || i.owner_id === owner)
    .filter((i) => kind === 'all' || i.kind === kind)
    .filter((i) => !term || [i.title, i.description, i.city, i.owner?.full_name ?? ''].some((t) => t.toLowerCase().includes(term)));
  const count = (s: ItemStatus) => base.filter((i) => i.status === s).length;
  const shown = base.filter((i) => tab === 'all' || i.status === tab);

  async function run(action: () => Promise<void>, done: string, undo?: () => Promise<void>) {
    try {
      await action();
      items.reload();
      reports.reload();
      notify(done, undefined, 'success', undo ? { label: t('Zhbëj'), onPress: () => run(undo, t('U zhbë')) } : undefined);
    } catch (e) {
      notify(t('Veprimi dështoi'), (e as Error).message, 'error');
    }
  }

  const hide = (i: Item) =>
    confirm(
      t('Hiq postimin nga publiku?'),
      t('“{title}” nuk do të duket më te postimet. Pronari e sheh ende te profili, dhe mund ta rikthesh kur të duash.', { title: i.title }),
      () => run(async () => { await setItemStatus(i.id, 'rejected'); await closeReportsForItem(i.id); }, t('Postimi u hoq nga publiku'), () => setItemStatus(i.id, 'approved')),
      t('Hiq nga publiku'),
    );
  const remove = (i: Item) =>
    confirm(
      t('Fshi postimin përgjithmonë?'),
      t('“{title}” fshihet bashkë me fotot, bisedat dhe raportimet e tij. Kjo nuk kthehet mbrapsht.', { title: i.title }),
      () => run(() => deleteItem(i.id), 'Postimi u fshi'),
      t('Fshi përgjithmonë'),
    );

  return (
    <AdminPage title={t('Postimet')} subtitle={t('Çdo postim, në çdo gjendje. Mirato, hiq nga publiku ose fshi.')}>
      {!!owner && (
        <View style={styles.ownerBar}>
          <Text style={styles.ownerText}>
            Postimet e <Text style={{ fontFamily: font.medium }}>{name ?? t('përdoruesit')}</Text>
          </Text>
          <Pressable onPress={() => router.setParams({ owner: undefined, name: undefined })} aria-label={t('Hiq filtrin e përdoruesit')} style={styles.ownerClear}>
            <X size={16} color={colors.primary} />
          </Pressable>
        </View>
      )}

      <View style={[styles.controls, wide && { flexDirection: 'row', alignItems: 'center' }]}>
        <View style={wide ? { flex: 1, maxWidth: 420 } : undefined}>
          <SearchBox value={q} onChange={(v) => { setQ(v); setLimit(PAGE); }} placeholder={t('Kërko titull, qytet ose emër')} />
        </View>
        <Tabs
          label={t('Lloji')}
          value={kind}
          onChange={setKind}
          tabs={[
            { key: 'all', label: t('Të dyja') },
            { key: 'lost', label: t('Humbur') },
            { key: 'found', label: t('Gjetur') },
          ]}
        />
      </View>

      <Tabs
        label={t('Gjendja')}
        value={tab}
        onChange={(t) => { setTab(t); setLimit(PAGE); }}
        tabs={[
          { key: 'all', label: t('Të gjitha'), count: base.length },
          { key: 'pending', label: t('Në pritje'), count: count('pending') },
          { key: 'approved', label: t('Aktive'), count: count('approved') },
          { key: 'returned', label: t('U kthyen'), count: count('returned') },
          { key: 'closed', label: t('Mbyllur'), count: count('closed') },
          { key: 'rejected', label: t('Jo publike'), count: count('rejected') },
        ]}
      />

      <Panel title={`${shown.length} ${shown.length === 1 ? t('postim') : t('postime')}`}>
        {items.loading && <EmptyState icon={<Inbox size={22} color={colors.primary} />} title={t('Po ngarkohen postimet…')} />}
        {items.error && <EmptyState icon={<Inbox size={22} color={colors.lost} />} title={t('Postimet nuk u ngarkuan')} text={items.error} />}
        {items.data && shown.length === 0 && (
          <EmptyState
            icon={<Inbox size={22} color={colors.primary} />}
            title={term || owner || kind !== 'all' ? t('Asnjë postim nuk përputhet') : t('Ende pa postime këtu')}
            text={term || owner || kind !== 'all' ? t('Provo një fjalë tjetër ose hiq filtrat.') : t('Kur dikush poston, postimi shfaqet këtu.')}
          />
        )}
        {shown.slice(0, limit).map((i) => {
          const n = reportCount.get(i.id) ?? 0;
          return (
            <Row key={i.id} onPress={() => router.push(`/item/${i.id}`)}>
              <ItemThumb kind={i.kind} photos={i.photos} category={i.category} />
              <View style={styles.info}>
                <View style={styles.titleRow}>
                  <Text style={styles.title} numberOfLines={1}>{i.title}</Text>
                  <KindTag kind={i.kind} />
                  {i.status === 'rejected' ? <Pill label={t('Jo publik')} bg={colors.lostBg} color={colors.lost} /> : <StatusTag status={i.status} />}
                  {n > 0 && (
                    <View style={styles.reported}>
                      <Flag size={12} color={colors.lost} />
                      <Text style={styles.reportedText}>{n} {n === 1 ? t('raportim') : t('raportime')}</Text>
                    </View>
                  )}
                </View>
                <View style={styles.meta}>
                  <MapPin size={12} color={colors.muted} />
                  <Text style={styles.muted} numberOfLines={1}>
                    {i.city} · {i.owner?.full_name ?? t('Përdorues')} · {timeAgo(i.created_at)}
                  </Text>
                </View>
              </View>
              <View style={styles.actions}>
                {i.status === 'pending' && (
                  <>
                    <Button small variant="secondary" label={t('Refuzo')} onPress={() => run(() => setItemStatus(i.id, 'rejected'), 'Postimi u refuzua', () => setItemStatus(i.id, 'pending'))} />
                    <Button small label={t('Mirato')} onPress={() => run(() => setItemStatus(i.id, 'approved'), 'Postimi u miratua', () => setItemStatus(i.id, 'pending'))} />
                  </>
                )}
                {i.status === 'approved' && <Button small variant="secondary" icon={<EyeOff size={15} color={colors.text} />} label={t('Hiq nga publiku')} onPress={() => hide(i)} />}
                {i.status === 'rejected' && (
                  <Button small variant="secondary" icon={<RotateCcw size={15} color={colors.text} />} label={t('Rikthe')} onPress={() => run(() => setItemStatus(i.id, 'approved'), t('Postimi u rikthye'))} />
                )}
                <TrashButton onPress={() => remove(i)} />
              </View>
            </Row>
          );
        })}
        {shown.length > limit && (
          <View style={styles.moreRow}>
            <Button small variant="secondary" label={`Shfaq edhe ${Math.min(PAGE, shown.length - limit)}`} onPress={() => setLimit((l) => l + PAGE)} />
          </View>
        )}
      </Panel>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  controls: { gap: 12, justifyContent: 'space-between' },
  ownerBar: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 8, paddingLeft: 16, paddingRight: 6, minHeight: 40, borderRadius: 99, backgroundColor: colors.primaryLight },
  ownerText: { fontSize: 14, fontFamily: font.regular, color: colors.primary },
  ownerClear: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, minWidth: 200, gap: 4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  title: { fontSize: 15, fontFamily: font.medium, color: colors.text, flexShrink: 1 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  muted: { fontFamily: font.regular, fontSize: 13, color: colors.muted, flexShrink: 1 },
  reported: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99, backgroundColor: colors.lostBg },
  reportedText: { fontSize: 12, fontFamily: font.medium, color: colors.lost },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 'auto' },
  moreRow: { alignItems: 'center', paddingVertical: 16, borderTopWidth: 1, borderTopColor: ink(0.06) },
});
