import { router } from 'expo-router';
import { Flag } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { AdminPage, EmptyRow, Panel, Row } from '@/components/admin-ui';
import { Button } from '@/components/button';
import { useQuery } from '@/hooks/use-query';
import { closeReport, deleteItem, openReports } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { confirm, notify } from '@/lib/notify';
import { font, colors } from '@/theme';

export default function AdminReports() {
  const { data, reload } = useQuery('reports-all', openReports);

  async function run(action: () => Promise<void>) {
    try {
      await action();
      reload();
    } catch (e) {
      notify('Veprimi dështoi', (e as Error).message);
    }
  }

  return (
    <AdminPage title="Raportimet" subtitle={`${data?.length ?? 0} raportime të hapura`}>
      <Panel title="Të hapura">
        {data?.length === 0 && <EmptyRow text="Nuk ka raportime të hapura." />}
        {data?.map((r) => (
          <Row key={r.id}>
            <View style={styles.icon}>
              <Flag size={16} color={colors.lost} />
            </View>
            <View style={styles.info}>
              <Text style={styles.title}>{r.reason}</Text>
              <Text style={styles.muted}>
                Postimi: “{r.item?.title ?? 'i fshirë'}” · {timeAgo(r.created_at)}
              </Text>
              {r.comment && <Text style={styles.comment}>“{r.comment}”</Text>}
            </View>
            <Button small variant="secondary" label="Hap postimin" onPress={() => router.push(`/item/${r.item_id}`)} />
            <Button small variant="secondary" label="Mbyll – s’ka shkelje" onPress={() => run(() => closeReport(r.id))} />
            <Button
              small
              variant="danger"
              label="Fshi postimin"
              onPress={() => confirm('Fshi postimin?', 'Postimi do të fshihet përgjithmonë.', () => run(() => deleteItem(r.item_id)), 'Fshi')}
            />
          </Row>
        ))}
      </Panel>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  icon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.lostBg, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, minWidth: 200, gap: 3 },
  title: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  muted: { fontFamily: font.regular, fontSize: 13, color: colors.muted },
  comment: { fontFamily: font.regular, fontSize: 13, color: colors.text },
});
