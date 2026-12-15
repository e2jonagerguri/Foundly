import { router } from 'expo-router';
import { ChevronRight, CircleCheck, Clock, Flag, Inbox, MapPin, Package, ShieldCheck } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { AdminPage, EmptyState, ItemThumb, Panel, Row } from '@/components/admin-ui';
import { Button } from '@/components/button';
import { KindTag, Pill, StatusTag } from '@/components/tag';
import { useLayout } from '@/hooks/use-layout';
import { useQuery } from '@/hooks/use-query';
import { allItems, openReports, setItemStatus } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate, timeAgo } from '@/lib/format';
import { notify } from '@/lib/notify';
import { colors, font, panel } from '@/theme';

type Hover = PressableStateCallbackType & { hovered?: boolean };

export default function AdminDashboard() {
  const { profile } = useAuth();
  const items = useQuery('admin-items', allItems);
  const reports = useQuery('reports', openReports);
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
      notify(status === 'approved' ? 'Postimi u miratua' : 'Postimi u refuzua', undefined, 'success');
    } catch (e) {
      notify('Veprimi dështoi', (e as Error).message, 'error');
    }
  }

  const first = profile?.full_name.split(' ')[0] ?? '';
  const loaded = !!items.data;

  return (
    <AdminPage
      title={`Përshëndetje, ${first}`}
      subtitle={`${formatDate(new Date().toISOString()).split(',')[0]} · ${
        !loaded ? '…' : todo === 0 ? 'Gjithçka është në rregull, asgjë nuk pret ty.' : `${todo} ${todo === 1 ? 'gjë pret' : 'gjëra presin'} vendimin tënd.`
      }`}>
      <View style={[styles.strip, !wide && styles.stripCompact]}>
        <Stat first compact={!wide} value={loaded ? pending.length : undefined} label="Në pritje" hint="presin miratimin" icon={<Clock size={18} color={pending.length ? colors.text : colors.muted} />} bg={colors.bg} alert={pending.length > 0} onPress={() => router.push({ pathname: '/admin/posts', params: { status: 'pending' } })} />
        <Stat compact={!wide} value={reports.data?.length} label="Raportime" hint="të hapura" icon={<Flag size={18} color={colors.lost} />} bg={colors.lostBg} alert={!!reports.data?.length} onPress={() => router.push('/admin/reports')} />
        <Stat compact={!wide} value={loaded ? live.length : undefined} label="Aktive" hint="postime publike" icon={<Package size={18} color={colors.primary} />} bg={colors.primaryLight} onPress={() => router.push({ pathname: '/admin/posts', params: { status: 'approved' } })} />
        <Stat compact={!wide} value={loaded ? returned : undefined} label="U kthyen" hint="te pronari" icon={<CircleCheck size={18} color={colors.found} />} bg={colors.foundBg} onPress={() => router.push({ pathname: '/admin/posts', params: { status: 'returned' } })} />
      </View>

      <View style={styles.cols}>
        <Panel title="Në pritje të miratimit" grow={2} right={pending.length > 0 ? <Pill label={`${pending.length}`} bg={colors.bg} color={colors.text} /> : undefined}>
          {loaded && pending.length === 0 && (
            <EmptyState inline icon={<CircleCheck size={16} color={colors.found} />} title="Radha është bosh" text="Postimet e reja dalin këtu para se të bëhen publike." />
          )}
          {pending.slice(0, 6).map((i) => (
            <Row key={i.id} onPress={() => router.push(`/item/${i.id}`)}>
              <ItemThumb kind={i.kind} photos={i.photos} category={i.category} />
              <View style={styles.info}>
                <View style={styles.titleRow}>
                  <Text style={styles.itemTitle}>{i.title}</Text>
                  <KindTag kind={i.kind} />
                </View>
                <View style={styles.meta}>
                  <MapPin size={12} color={colors.muted} />
                  <Text style={styles.muted}>
                    {i.city} · {i.owner?.full_name ?? 'Përdorues'} · {timeAgo(i.created_at)}
                  </Text>
                </View>
                {!!i.description && (
                  <Text style={styles.muted} numberOfLines={2}>
                    {i.description}
                  </Text>
                )}
              </View>
              <View style={styles.actions}>
                <Button small variant="secondary" label="Refuzo" onPress={() => decide(i.id, 'rejected')} />
                <Button small label="Mirato" onPress={() => decide(i.id, 'approved')} />
              </View>
            </Row>
          ))}
          {pending.length > 6 && <FooterLink label={`Shiko të ${pending.length} postimet në pritje`} onPress={() => router.push({ pathname: '/admin/posts', params: { status: 'pending' } })} />}
        </Panel>

          <Panel grow={1} title="Raportimet" right={<LinkText label="Të gjitha" onPress={() => router.push('/admin/reports')} />}>
            {reports.data?.length === 0 && <EmptyState inline icon={<ShieldCheck size={16} color={colors.found} />} title="Asnjë raportim i hapur" text="Gjithçka në rregull." />}
            {reports.data?.slice(0, 4).map((r) => (
              <Row key={r.id} onPress={() => router.push('/admin/reports')}>
                <View style={styles.flag}>
                  <Flag size={16} color={colors.lost} />
                </View>
                <View style={styles.info}>
                  <Text style={styles.itemTitle} numberOfLines={1}>{r.reason}</Text>
                  <Text style={styles.muted} numberOfLines={1}>
                    “{r.item?.title ?? 'Postim i fshirë'}” · {timeAgo(r.created_at)}
                  </Text>
                </View>
              </Row>
            ))}
          </Panel>

      </View>

      <View style={[styles.cols, { alignItems: 'flex-start' }]}>
        <Panel grow={2} title="Postimet e fundit" right={<LinkText label="Të gjitha postimet" onPress={() => router.push('/admin/posts')} />}>
          {loaded && all.length === 0 && <EmptyState inline icon={<Inbox size={16} color={colors.muted} />} title="Ende pa postime" text="Postimi i parë do të shfaqet këtu." />}
          {all.slice(0, 6).map((i) => (
            <Row key={i.id} onPress={() => router.push(`/item/${i.id}`)}>
              <ItemThumb kind={i.kind} photos={i.photos} category={i.category} size={44} />
              <View style={styles.info}>
                <Text style={styles.itemTitle} numberOfLines={1}>{i.title}</Text>
                <Text style={styles.muted} numberOfLines={1}>
                  {i.city} · {i.owner?.full_name ?? 'Përdorues'} · {timeAgo(i.created_at)}
                </Text>
              </View>
              <KindTag kind={i.kind} />
              {i.status === 'rejected' ? <Pill label="Jo publik" bg={colors.lostBg} color={colors.lost} /> : <StatusTag status={i.status} />}
            </Row>
          ))}
        </Panel>
          <Panel grow={1} title="Postime aktive sipas qytetit">
            {loaded && cities.length === 0 && <EmptyState inline icon={<MapPin size={16} color={colors.muted} />} title="Ende pa postime aktive" text="Grafiku mbushet kur miratohen postimet e para." />}
            {cities.length > 0 && (
              <View style={styles.bars}>
                {cities.map(([city, n]) => (
                  <View key={city} style={styles.barRow}>
                    <Text style={styles.barCity} numberOfLines={1}>{city}</Text>
                    <View style={styles.barTrack}>
                      <View style={[styles.barFill, { width: `${Math.max(6, (n / top) * 100)}%` }]} />
                    </View>
                    <Text style={styles.barN}>{n}</Text>
                  </View>
                ))}
              </View>
            )}
          </Panel>
      </View>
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
      <View style={styles.statTop}>
        <View style={[styles.statIcon, { backgroundColor: bg }]}>{icon}</View>
        <Text style={styles.statLabel}>{label}</Text>
        {alert && <View style={styles.statDot} />}
      </View>
      <View style={styles.statBottom}>
        <Text style={styles.statValue}>{value ?? '–'}</Text>
        <Text style={styles.statHint} numberOfLines={1}>{hint}</Text>
      </View>
    </Pressable>
  );
}

function LinkText({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable role="link" onPress={onPress} hitSlop={8} style={(s: Hover) => [styles.linkBox, s.hovered && { backgroundColor: colors.primaryLight }]}>
      <Text style={styles.link}>{label}</Text>
    </Pressable>
  );
}

function FooterLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable role="link" onPress={onPress} style={(s: Hover) => [styles.footer, s.hovered && { backgroundColor: '#FAFAF8' }]}>
      <Text style={styles.link}>{label}</Text>
      <ChevronRight size={16} color={colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  strip: { ...panel, flexDirection: 'row', overflow: 'hidden' },
  stripCompact: { flexWrap: 'wrap' },
  stat: { flexGrow: 1, flexBasis: 0, gap: 14, paddingHorizontal: 20, paddingVertical: 18 },
  statDivider: { borderLeftWidth: 1, borderLeftColor: 'rgba(43,47,54,0.07)' },
  statCompact: { flexBasis: '50%', borderTopWidth: 1, borderTopColor: 'rgba(43,47,54,0.07)', marginTop: -1 },
  statHover: { backgroundColor: '#FAFAF8' },
  statTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  statLabel: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  statDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.lost, marginLeft: 'auto' },
  statBottom: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  statValue: { fontSize: 34, lineHeight: 38, fontFamily: font.medium, letterSpacing: -1, color: colors.text },
  statHint: { flexShrink: 1, fontSize: 13, fontFamily: font.regular, color: colors.muted },
  cols: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'stretch' },
  side: { flexGrow: 1, flexShrink: 1, flexBasis: 320, minWidth: 0, gap: 16 },
  info: { flex: 1, minWidth: 160, gap: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  actions: { flexDirection: 'row', gap: 8, marginLeft: 'auto' },
  itemTitle: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  muted: { fontFamily: font.regular, fontSize: 13, color: colors.muted },
  flag: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.lostBg, alignItems: 'center', justifyContent: 'center' },
  linkBox: { paddingHorizontal: 10, paddingVertical: 6, marginVertical: -6, marginRight: -10, borderRadius: 99 },
  link: { fontSize: 14, fontFamily: font.medium, color: colors.primary },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 48, borderTopWidth: 1, borderTopColor: 'rgba(43,47,54,0.06)' },
  bars: { gap: 12, paddingHorizontal: 20, paddingTop: 4, paddingBottom: 20 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  barCity: { width: 92, fontSize: 14, fontFamily: font.regular, color: colors.text },
  barTrack: { flex: 1, height: 10, borderRadius: 5, backgroundColor: colors.bg, overflow: 'hidden' },
  barFill: { height: 10, borderRadius: 5, backgroundColor: colors.primary },
  barN: { width: 24, textAlign: 'right', fontSize: 14, fontFamily: font.medium, color: colors.text },
});
