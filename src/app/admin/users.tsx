import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AdminPage, Panel, Row } from '@/components/admin-ui';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Chip, Field } from '@/components/form';
import { Pill } from '@/components/tag';
import { useQuery } from '@/hooks/use-query';
import { listProfiles, setBlocked } from '@/lib/api';
import { notify } from '@/lib/notify';
import { font, colors } from '@/theme';

type Filter = 'all' | 'user' | 'admin' | 'blocked';

export default function AdminUsers() {
  const { data, reload } = useQuery('profiles', listProfiles);
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');

  const all = data ?? [];
  const shown = all
    .filter((p) => (filter === 'all' ? true : filter === 'blocked' ? p.is_blocked : p.role === filter))
    .filter((p) => !q.trim() || p.full_name.toLowerCase().includes(q.trim().toLowerCase()));

  async function toggle(id: string, blocked: boolean) {
    try {
      await setBlocked(id, blocked);
      reload();
    } catch (e) {
      notify('Veprimi dështoi', (e as Error).message);
    }
  }

  return (
    <AdminPage title="Përdoruesit" subtitle={`${all.length} përdorues gjithsej. Adminët e rinj shtohen vetëm nga Supabase, jo nga aplikacioni.`}>
      <View style={{ maxWidth: 420 }}>
        <Field label="Kërko përdorues" placeholder="Emri ose mbiemri" value={q} onChangeText={setQ} />
      </View>
      <View role="radiogroup" aria-label="Filtro përdoruesit" style={styles.filters}>
        <Chip label={`Të gjithë · ${all.length}`} selected={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip label={`Përdorues · ${all.filter((p) => p.role === 'user').length}`} selected={filter === 'user'} onPress={() => setFilter('user')} />
        <Chip label={`Admin · ${all.filter((p) => p.role === 'admin').length}`} selected={filter === 'admin'} onPress={() => setFilter('admin')} />
        <Chip label={`Të bllokuar · ${all.filter((p) => p.is_blocked).length}`} selected={filter === 'blocked'} onPress={() => setFilter('blocked')} />
      </View>
      <Panel title="Lista">
        {shown.map((p) => (
          <Row key={p.id}>
            <Avatar name={p.full_name} size={34} />
            <View style={styles.info}>
              <Text style={styles.name}>{p.full_name}</Text>
              <Text style={styles.muted}>{p.city ?? '–'}</Text>
            </View>
            {p.role === 'admin' ? <Pill label="Admin" bg={colors.primaryLight} color={colors.primary} /> : <Pill label="Përdorues" bg={colors.bg} color={colors.muted} />}
            {p.is_blocked ? <Pill label="Bllokuar" bg={colors.lostBg} color={colors.lost} /> : <Pill label="Aktiv" bg={colors.foundBg} color={colors.found} />}
            {p.role !== 'admin' &&
              (p.is_blocked ? (
                <Button small variant="secondary" label="Zhblloko" onPress={() => toggle(p.id, false)} />
              ) : (
                <Button small variant="dangerOutline" label="Blloko" onPress={() => toggle(p.id, true)} />
              ))}
          </Row>
        ))}
      </Panel>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  info: { flex: 1, minWidth: 140 },
  name: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  muted: { fontFamily: font.regular, fontSize: 13, color: colors.muted },
});
