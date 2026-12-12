import { router } from 'expo-router';
import { CircleCheck, Clock, Flag, MapPin, Package } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AdminPage, EmptyRow, Panel, Row } from '@/components/admin-ui';
import { Button } from '@/components/button';
import { KindTag } from '@/components/tag';
import { useQuery } from '@/hooks/use-query';
import { adminStats, openReports, pendingItems, setItemStatus } from '@/lib/api';
import { formatDate, timeAgo } from '@/lib/format';
import { notify } from '@/lib/notify';
import { font, colors } from '@/theme';

export default function AdminDashboard() {
  const stats = useQuery('stats', adminStats);
  const pending = useQuery('pending', pendingItems);
  const reports = useQuery('reports', openReports);

  async function decide(id: number, status: 'approved' | 'rejected') {
    try {
      await setItemStatus(id, status);
      pending.reload();
      stats.reload();
    } catch (e) {
      notify('Veprimi dështoi', (e as Error).message);
    }
  }

  const s = stats.data;
  return (
    <AdminPage title="Paneli" subtitle={formatDate(new Date().toISOString()).split(',')[0]}>
      <View style={styles.stats}>
        <Stat icon={<Clock size={22} color={colors.text} />} bg={colors.bg} value={s?.pending} label="Në pritje të miratimit" />
        <Stat icon={<Flag size={22} color={colors.lost} />} bg={colors.lostBg} value={s?.openReports} label="Raportime të hapura" />
        <Stat icon={<Package size={22} color={colors.primary} />} bg={colors.primaryLight} value={s?.live} label="Postime aktive" />
        <Stat icon={<CircleCheck size={22} color={colors.found} />} bg={colors.foundBg} value={s?.returned} label="Sende të kthyera" />
      </View>

      <View style={styles.cols}>
        <Panel title="Në pritje të miratimit" grow={2}>
          {pending.data?.length === 0 && <EmptyRow text="Asgjë për të miratuar. 🎉" />}
          {pending.data?.map((i) => (
            <Row key={i.id}>
              <View style={[styles.thumb, { backgroundColor: i.kind === 'lost' ? colors.lostBg : colors.foundBg }]}>
                <Package size={18} color={i.kind === 'lost' ? colors.lost : colors.found} />
              </View>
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
        </Panel>

        <Panel title="Raportimet e fundit" grow={1} right={<Text style={styles.link} onPress={() => router.push('/admin/reports')}>Shiko të gjitha</Text>}>
          {reports.data?.length === 0 && <EmptyRow text="Nuk ka raportime të hapura." />}
          {reports.data?.slice(0, 5).map((r) => (
            <Row key={r.id}>
              <View style={[styles.thumb, { backgroundColor: colors.lostBg }]}>
                <Flag size={16} color={colors.lost} />
              </View>
              <View style={styles.info}>
                <Text style={styles.itemTitle}>{r.reason}</Text>
                <Text style={styles.muted}>“{r.item?.title ?? 'Postim i fshirë'}” · {timeAgo(r.created_at)}</Text>
              </View>
              <Button small variant="secondary" label="Shiko" onPress={() => router.push('/admin/reports')} />
            </Row>
          ))}
        </Panel>
      </View>
    </AdminPage>
  );
}

function Stat({ icon, bg, value, label }: { icon: ReactNode; bg: string; value?: number; label: string }) {
  return (
    <View style={styles.stat}>
      <View style={[styles.statIcon, { backgroundColor: bg }]}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={styles.statValue}>{value ?? '–'}</Text>
        <Text style={styles.muted}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  stat: { flexGrow: 1, flexBasis: 200, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  statIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontSize: 24, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text },
  cols: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' },
  thumb: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, minWidth: 160, gap: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  actions: { flexDirection: 'row', gap: 8 },
  itemTitle: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  muted: { fontFamily: font.regular, fontSize: 12, color: colors.muted },
  link: { fontSize: 13, fontFamily: font.medium, color: colors.primary },
});
