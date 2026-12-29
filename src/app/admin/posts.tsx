import { router, useLocalSearchParams } from 'expo-router';
import { EyeOff, Flag, Inbox, MapPin, RotateCcw, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { AdminPage, EmptyState, ItemThumb, Panel, Row, SearchBox, Tabs, TrashButton } from '@/components/admin-ui';
import { Button } from '@/components/button';
import { KindTag, Pill, StatusTag } from '@/components/tag';
import { useLayout } from '@/hooks/use-layout';
import { useQuery } from '@/hooks/use-query';
import { allItems, closeReportsForItem, deleteItem, openReports, setItemStatus } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { confirm, notify } from '@/lib/notify';
import type { Item, ItemKind, ItemStatus } from '@/lib/types';
import { colors, font } from '@/theme';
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
      () => run(() => deleteItem(i.id), t('Postimi u fshi')),
      t('Fshi përgjithmonë'),
    );

  return (
    <AdminPage title={t('Postimet')} subtitle={t('Çdo postim, në çdo gjendje. Mirato, hiq nga publiku ose fshi.')}>
      {!!owner && (
        <View className="flex-row items-center self-start gap-2 pl-4 pr-1.5 min-h-10 rounded-[99px] bg-primary-light">
          <Text className="text-[14px] font-body text-primary">
            Postimet e <Text style={{ fontFamily: font.medium }}>{name ?? t('përdoruesit')}</Text>
          </Text>
          <Pressable onPress={() => router.setParams({ owner: undefined, name: undefined })} aria-label={t('Hiq filtrin e përdoruesit')} className="w-[30px] h-[30px] rounded-[15px] items-center justify-center">
            <X size={16} color={colors.primary} />
          </Pressable>
        </View>
      )}

      <View className="gap-3 justify-between" style={wide && { flexDirection: 'row', alignItems: 'center' }}>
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
              <View className="flex-1 min-w-[200px] gap-1">
                <View className="flex-row items-center gap-2 flex-wrap">
                  <Text className="text-[15px] font-strong text-text shrink" numberOfLines={1}>{i.title}</Text>
                  <KindTag kind={i.kind} />
                  {i.status === 'rejected' ? <Pill label={t('Jo publik')} bg={colors.lostBg} color={colors.lost} /> : <StatusTag status={i.status} />}
                  {n > 0 && (
                    <View className="flex-row items-center gap-1 px-2 py-[3px] rounded-[99px] bg-lost-bg">
                      <Flag size={12} color={colors.lost} />
                      <Text className="text-[12px] font-strong text-lost">{n} {n === 1 ? t('raportim') : t('raportime')}</Text>
                    </View>
                  )}
                </View>
                <View className="flex-row items-center gap-1">
                  <MapPin size={12} color={colors.muted} />
                  <Text className="font-body text-[13px] text-muted shrink" numberOfLines={1}>
                    {i.city} · {i.owner?.full_name ?? t('Përdorues')} · {timeAgo(i.created_at)}
                  </Text>
                </View>
              </View>
              <View className="flex-row items-center gap-2 ml-auto">
                {i.status === 'pending' && (
                  <>
                    <Button small variant="secondary" label={t('Refuzo')} onPress={() => run(() => setItemStatus(i.id, 'rejected'), t('Postimi u refuzua'), () => setItemStatus(i.id, 'pending'))} />
                    <Button small label={t('Mirato')} onPress={() => run(() => setItemStatus(i.id, 'approved'), t('Postimi u miratua'), () => setItemStatus(i.id, 'pending'))} />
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
          <View className="items-center py-4 border-t border-t-ink-6">
            <Button small variant="secondary" label={`Shfaq edhe ${Math.min(PAGE, shown.length - limit)}`} onPress={() => setLimit((l) => l + PAGE)} />
          </View>
        )}
      </Panel>
    </AdminPage>
  );
}

