import { router } from 'expo-router';
import { ChevronRight, CircleCheck, Clock, Flag, Inbox, Lightbulb, MapPin, Package, ShieldCheck } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { cn } from '@/lib/cn';
import { AdminPage, EmptyState, ItemThumb, Panel, Row } from '@/components/admin-ui';
import { Button } from '@/components/button';
import { KindTag, Pill, StatusTag } from '@/components/tag';
import { useLayout } from '@/hooks/use-layout';
import { useQuery } from '@/hooks/use-query';
import { adminOtherSummary, allItems, openReports, setItemStatus } from '@/lib/api';
import { OTHER_PLACES } from '@/lib/other-places';
import { useAuth } from '@/lib/auth';
import { formatDate, timeAgo } from '@/lib/format';
import { notify } from '@/lib/notify';
import { colors, ink, panel } from '@/theme';
import { reportReasonLabel } from '@/components/report-dialog';
import { t } from '@/lib/i18n';

type Hover = PressableStateCallbackType & { hovered?: boolean };

export default function AdminDashboard() {
  const { profile } = useAuth();
  const items = useQuery('admin-items', allItems);
  const reports = useQuery('reports', openReports);
  const other = useQuery('admin-other', adminOtherSummary);
  const { wide } = useLayout();

  const all = items.data ?? [];
  const pending = all.filter((i) => i.status === 'pending').sort((a, b) => a.created_at.localeCompare(b.created_at)); // oldest waits first
  const live = all.filter((i) => i.status === 'approved');
  const returned = all.filter((i) => i.status === 'returned').length;
  const reportedPosts = new Set(reports.data?.map((r) => r.item_id)).size;
  const todo = pending.length + reportedPosts;

  const cities = Object.entries(live.reduce<Record<string, number>>((m, i) => ({ ...m, [i.city]: (m[i.city] ?? 0) + 1 }), {}))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const top = cities[0]?.[1] ?? 1;

  async function decide(id: number, status: 'approved' | 'rejected') {
    try {
      await setItemStatus(id, status);
      items.reload();
      notify(status === 'approved' ? t('Postimi u miratua') : t('Postimi u refuzua'), undefined, 'success');
    } catch (e) {
      notify(t('Veprimi dështoi'), (e as Error).message, 'error');
    }
  }

  const first = profile?.full_name.split(' ')[0] ?? '';
  const loaded = !!items.data;

  return (
    <AdminPage
      title={t('Përshëndetje, {name}', { name: first })}
      subtitle={`${formatDate(new Date().toISOString()).split(',')[0]} · ${
        !loaded ? '…' : todo === 0 ? t('Gjithçka është në rregull, asgjë nuk pret ty.') : todo === 1 ? t('1 gjë pret vendimin tënd.') : t('{n} gjëra presin vendimin tënd.', { n: todo })
      }`}>
      <View className={cn('flex-row overflow-hidden', !wide && 'flex-wrap')} style={styles.strip}>
        <Stat first compact={!wide} value={loaded ? pending.length : undefined} label={t('Në pritje')} hint={t('presin miratimin')} icon={<Clock size={18} color={pending.length ? colors.text : colors.muted} />} bg={colors.bg} alert={pending.length > 0} onPress={() => router.push({ pathname: '/admin/posts', params: { status: 'pending' } })} />
        <Stat compact={!wide} value={reports.data?.length} label={t('Raportime')} hint={t('të hapura')} icon={<Flag size={18} color={colors.lost} />} bg={colors.lostBg} alert={!!reports.data?.length} onPress={() => router.push('/admin/reports')} />
        <Stat compact={!wide} value={loaded ? live.length : undefined} label={t('Aktive')} hint={t('postime publike')} icon={<Package size={18} color={colors.primary} />} bg={colors.primaryLight} onPress={() => router.push({ pathname: '/admin/posts', params: { status: 'approved' } })} />
        <Stat compact={!wide} value={loaded ? returned : undefined} label={t('U kthyen')} hint={t('te pronari')} icon={<CircleCheck size={18} color={colors.found} />} bg={colors.foundBg} onPress={() => router.push({ pathname: '/admin/posts', params: { status: 'returned' } })} />
      </View>

      <View className="flex-row flex-wrap gap-4 items-stretch">
        <Panel title={t('Në pritje të miratimit')} grow={2} right={pending.length > 0 ? <Pill label={`${pending.length}`} bg={colors.bg} color={colors.text} /> : undefined}>
          {loaded && pending.length === 0 && (
            <EmptyState inline icon={<CircleCheck size={16} color={colors.found} />} title={t('Radha është bosh')} text={t('Postimet e reja dalin këtu para se të bëhen publike.')} />
          )}
          {pending.slice(0, 6).map((i) => (
            <Row key={i.id} onPress={() => router.push(`/item/${i.id}`)}>
              <ItemThumb kind={i.kind} photos={i.photos} category={i.category} />
              <View className="flex-1 min-w-[160px] gap-[3px]">
                <View className="flex-row items-center gap-2 flex-wrap">
                  <Text className="text-[15px] font-strong text-text">{i.title}</Text>
                  <KindTag kind={i.kind} />
                </View>
                <View className="flex-row items-center gap-1">
                  <MapPin size={12} color={colors.muted} />
                  <Text className="font-body text-[13px] text-muted">
                    {i.city} · {i.owner?.full_name ?? t('Përdorues')} · {timeAgo(i.created_at)}
                  </Text>
                </View>
                {!!i.description && (
                  <Text className="font-body text-[13px] text-muted" numberOfLines={2}>
                    {i.description}
                  </Text>
                )}
              </View>
              <View className="flex-row gap-2 ml-auto">
                <Button small variant="secondary" label={t('Refuzo')} onPress={() => decide(i.id, 'rejected')} />
                <Button small label={t('Mirato')} onPress={() => decide(i.id, 'approved')} />
              </View>
            </Row>
          ))}
          {pending.length > 6 && <FooterLink label={t('Shiko të {n} postimet në pritje', { n: pending.length })} onPress={() => router.push({ pathname: '/admin/posts', params: { status: 'pending' } })} />}
        </Panel>

          <Panel grow={1} title={t('Raportimet')} right={<LinkText label={t('Të gjitha')} onPress={() => router.push('/admin/reports')} />}>
            {reports.data?.length === 0 && <EmptyState inline icon={<ShieldCheck size={16} color={colors.found} />} title={t('Asnjë raportim i hapur')} text={t('Gjithçka në rregull.')} />}
            {reports.data?.slice(0, 4).map((r) => (
              <Row key={r.id} onPress={() => router.push('/admin/reports')}>
                <View className="w-10 h-10 rounded-[12px] bg-lost-bg items-center justify-center">
                  <Flag size={16} color={colors.lost} />
                </View>
                <View className="flex-1 min-w-[160px] gap-[3px]">
                  <Text className="text-[15px] font-strong text-text" numberOfLines={1}>{reportReasonLabel(r.reason)}</Text>
                  <Text className="font-body text-[13px] text-muted" numberOfLines={1}>
                    {r.reported_user_id ? `${t('Person')}: ${r.reported?.full_name ?? t('një përdorues')}` : `“${r.item?.title ?? t('Postim i fshirë')}”`} · {timeAgo(r.created_at)}
                  </Text>
                </View>
              </Row>
            ))}
          </Panel>

      </View>

      <View style={[styles.cols, { alignItems: 'flex-start' }]}>
        <Panel grow={2} title={t('Postimet e fundit')} right={<LinkText label={t('Të gjitha postimet')} onPress={() => router.push('/admin/posts')} />}>
          {loaded && all.length === 0 && <EmptyState inline icon={<Inbox size={16} color={colors.muted} />} title={t('Ende pa postime')} text={t('Postimi i parë do të shfaqet këtu.')} />}
          {all.slice(0, 6).map((i) => (
            <Row key={i.id} onPress={() => router.push(`/item/${i.id}`)}>
              <ItemThumb kind={i.kind} photos={i.photos} category={i.category} size={44} />
              <View className="flex-1 min-w-[160px] gap-[3px]">
                <Text className="text-[15px] font-strong text-text" numberOfLines={1}>{i.title}</Text>
                <Text className="font-body text-[13px] text-muted" numberOfLines={1}>
                  {i.city} · {i.owner?.full_name ?? t('Përdorues')} · {timeAgo(i.created_at)}
                </Text>
              </View>
              <KindTag kind={i.kind} />
              {i.status === 'rejected' ? <Pill label={t('Jo publik')} bg={colors.lostBg} color={colors.lost} /> : <StatusTag status={i.status} />}
            </Row>
          ))}
        </Panel>
          <Panel grow={1} title={t('Postime aktive sipas qytetit')}>
            {loaded && cities.length === 0 && <EmptyState inline icon={<MapPin size={16} color={colors.muted} />} title={t('Ende pa postime aktive')} text={t('Grafiku mbushet kur miratohen postimet e para.')} />}
            {cities.length > 0 && (
              <View className="gap-3 px-5 pt-1 pb-5">
                {cities.map(([city, n]) => (
                  <View key={city} className="flex-row items-center gap-3">
                    <Text className="w-[92px] text-[14px] font-body text-text" numberOfLines={1}>{city}</Text>
                    <View className="flex-1 h-2.5 rounded-[5px] bg-bg overflow-hidden">
                      <View className="h-2.5 rounded-[5px] bg-primary" style={{ width: `${Math.max(6, (n / top) * 100)}%` }} />
                    </View>
                    <Text className="w-6 text-right text-[14px] font-strong text-text">{n}</Text>
                  </View>
                ))}
              </View>
            )}
          </Panel>
      </View>

      <Panel title={t('Zgjedhjet “Tjetër”')} right={<LinkText label={t('Shiko të gjitha')} onPress={() => router.push('/admin/other')} />}>
        {other.data && other.data.top.length === 0 && <EmptyState inline icon={<Lightbulb size={16} color={colors.muted} />} title={t('Ende asgjë')} text={t('Kur dikush zgjedh “Tjetër”, del këtu: ndihmon të vendosësh cilat opsione të shtohen.')} />}
        {other.data?.top
          .slice()
          .sort((a, b) => b.n - a.n)
          .slice(0, 4)
          .map((x) => (
            <Row key={x.context + x.value} onPress={() => router.push('/admin/other')}>
              <View className="w-10 h-10 rounded-[12px] bg-primary-light items-center justify-center">
                <Lightbulb size={16} color={colors.primary} />
              </View>
              <View className="flex-1 min-w-[160px] gap-[3px]">
                <Text className="text-[15px] font-strong text-text" numberOfLines={1}>{x.value}</Text>
                <Text className="font-body text-[13px] text-muted" numberOfLines={1}>{t(OTHER_PLACES.find((p) => p.key === x.context)?.label ?? '')}</Text>
              </View>
              <Text className="text-[15px] font-strong text-text">×{x.n}</Text>
            </Row>
          ))}
      </Panel>
    </AdminPage>
  );
}

function Stat({ icon, bg, value, label, hint, compact, first, alert, onPress }: { icon: ReactNode; bg: string; value?: number; label: string; hint: string; compact: boolean; first?: boolean; alert?: boolean; onPress: () => void }) {
  return (
    <Pressable
      role="link"
      aria-label={`${label}: ${value ?? ''} ${hint}`}
      onPress={onPress}
      style={(s: Hover) => [styles.stat, compact ? styles.statCompact : !first && styles.statDivider, s.hovered && styles.statHover]}>
      <View className="flex-row items-center gap-2.5">
        <View className="w-8 h-8 rounded-[10px] items-center justify-center" style={{ backgroundColor: bg }}>{icon}</View>
        <Text className="text-[14px] font-strong text-text">{label}</Text>
        {alert && <View className="w-2 h-2 rounded-[4px] bg-lost ml-auto" />}
      </View>
      <View className="flex-row items-baseline gap-2">
        <Text className="text-[34px] leading-[38px] font-strong tracking-[-1px] text-text">{value ?? '–'}</Text>
        <Text className="shrink text-[13px] font-body text-muted" numberOfLines={1}>{hint}</Text>
      </View>
    </Pressable>
  );
}

function LinkText({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable role="link" onPress={onPress} hitSlop={8} style={(s: Hover) => [styles.linkBox, s.hovered && { backgroundColor: colors.primaryLight }]}>
      <Text className="text-[14px] font-strong text-primary">{label}</Text>
    </Pressable>
  );
}

function FooterLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable role="link" onPress={onPress} style={(s: Hover) => [styles.footer, s.hovered && { backgroundColor: colors.surfaceHover }]}>
      <Text className="text-[14px] font-strong text-primary">{label}</Text>
      <ChevronRight size={16} color={colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  strip: { ...panel },
  stat: { flexGrow: 1, flexBasis: 0, gap: 14, paddingHorizontal: 20, paddingVertical: 18 },
  statDivider: { borderLeftWidth: 1, borderLeftColor: ink(0.07) },
  statCompact: { flexBasis: '50%', borderTopWidth: 1, borderTopColor: ink(0.07), marginTop: -1 },
  statHover: { backgroundColor: colors.surfaceHover },
  cols: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'stretch' },
  side: { flexGrow: 1, flexShrink: 1, flexBasis: 320, minWidth: 0, gap: 16 },
  linkBox: { paddingHorizontal: 10, paddingVertical: 6, marginVertical: -6, marginRight: -10, borderRadius: 99 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 48, borderTopWidth: 1, borderTopColor: ink(0.06) },
});
