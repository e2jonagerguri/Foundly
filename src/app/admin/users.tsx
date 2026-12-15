import { router } from 'expo-router';
import { Ban, FileText, UserRound } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { AdminPage, EmptyState, Panel, Row, SearchBox, Tabs } from '@/components/admin-ui';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Pill } from '@/components/tag';
import { useLayout } from '@/hooks/use-layout';
import { useQuery } from '@/hooks/use-query';
import { allItems, listProfiles, setBlocked } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import { confirm, notify } from '@/lib/notify';
import type { Profile } from '@/lib/types';
import { colors, font } from '@/theme';

type Filter = 'all' | 'user' | 'admin' | 'blocked';

export default function AdminUsers() {
  const { profile: me } = useAuth();
  const { data, error, reload } = useQuery('profiles', listProfiles);
  const items = useQuery('admin-items', allItems);
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const { wide } = useLayout();

  const all = data ?? [];
  const posts = new Map<string, number>();
  items.data?.forEach((i) => posts.set(i.owner_id, (posts.get(i.owner_id) ?? 0) + 1));
  const term = q.trim().toLowerCase();
  const shown = all
    .filter((p) => (filter === 'all' ? true : filter === 'blocked' ? p.is_blocked : p.role === filter))
    .filter((p) => !term || p.full_name.toLowerCase().includes(term) || (p.city ?? '').toLowerCase().includes(term));

  async function toggle(p: Profile, blocked: boolean) {
    try {
      await setBlocked(p.id, blocked);
      reload();
      notify(blocked ? `${p.full_name} u bllokua` : `${p.full_name} u zhbllokua`, undefined, 'success');
    } catch (e) {
      notify('Veprimi dështoi', (e as Error).message, 'error');
    }
  }

  const block = (p: Profile) =>
    confirm(`Blloko ${p.full_name}?`, 'Nuk mund të postojë as të shkruajë mesazhe derisa ta zhbllokosh. Postimet e tij mbeten; i heq nga faqja Postimet nëse duhet.', () => toggle(p, true), 'Blloko');

  return (
    <AdminPage title="Përdoruesit" subtitle={`${all.length} përdorues gjithsej. Adminët e rinj shtohen vetëm nga Supabase.`}>
      <View style={[styles.controls, wide && { flexDirection: 'row', alignItems: 'center' }]}>
        <View style={wide ? { flex: 1, maxWidth: 420 } : undefined}>
          <SearchBox value={q} onChange={setQ} placeholder="Kërko emër ose qytet" />
        </View>
        <Tabs
          label="Filtro përdoruesit"
          value={filter}
          onChange={setFilter}
          tabs={[
            { key: 'all', label: 'Të gjithë', count: all.length },
            { key: 'user', label: 'Përdorues', count: all.filter((p) => p.role === 'user').length },
            { key: 'admin', label: 'Admin', count: all.filter((p) => p.role === 'admin').length },
            { key: 'blocked', label: 'Të bllokuar', count: all.filter((p) => p.is_blocked).length },
          ]}
        />
      </View>

      <Panel title={`${shown.length} ${shown.length === 1 ? 'përdorues' : 'përdorues'}`}>
        {error && <EmptyState icon={<UserRound size={22} color={colors.lost} />} title="Lista nuk u ngarkua" text={error} />}
        {data && shown.length === 0 && <EmptyState icon={<UserRound size={22} color={colors.primary} />} title="Askush nuk përputhet" text="Provo një emër tjetër ose hiq filtrin." />}
        {shown.map((p) => {
          const n = posts.get(p.id) ?? 0;
          const self = p.id === me?.id;
          return (
            <Row key={p.id}>
              <Avatar name={p.full_name} size={40} />
              <View style={styles.info}>
                <View style={styles.nameRow}>
                  <Text style={styles.name}>{p.full_name}</Text>
                  {self && <Pill label="Ti" bg={colors.bg} color={colors.muted} />}
                  {p.role === 'admin' && <Pill label="Admin" bg={colors.primaryLight} color={colors.primary} />}
                  {p.is_blocked && <Pill label="Bllokuar" bg={colors.lostBg} color={colors.lost} />}
                </View>
                <Text style={styles.muted}>
                  {p.city ?? 'Pa qytet'} · u regjistrua {formatDate(p.created_at).split(',')[0]}
                </Text>
              </View>
              <View style={styles.actions}>
                <Pressable
                  role="link"
                  disabled={n === 0}
                  onPress={() => router.push({ pathname: '/admin/posts', params: { owner: p.id, name: p.full_name } })}
                  style={(s: PressableStateCallbackType & { hovered?: boolean }) => [styles.postsLink, n > 0 && s.hovered && styles.postsLinkHover]}>
                  <FileText size={15} color={n ? colors.primary : colors.muted} />
                  <Text style={[styles.postsText, !n && { color: colors.muted }]}>
                    {n} {n === 1 ? 'postim' : 'postime'}
                  </Text>
                </Pressable>
                {p.role !== 'admin' &&
                  (p.is_blocked ? (
                    <Button small variant="secondary" label="Zhblloko" onPress={() => toggle(p, false)} style={styles.btn} />
                  ) : (
                    <Button small variant="dangerOutline" icon={<Ban size={15} color={colors.lost} />} label="Blloko" onPress={() => block(p)} style={styles.btn} />
                  ))}
                {p.role === 'admin' && <View style={styles.btn} />}
              </View>
            </Row>
          );
        })}
      </Panel>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  controls: { gap: 12, justifyContent: 'space-between' },
  info: { flex: 1, minWidth: 180, gap: 3 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  name: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  muted: { fontFamily: font.regular, fontSize: 13, color: colors.muted },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 'auto' },
  postsLink: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 12, borderRadius: 99 },
  postsLinkHover: { backgroundColor: colors.primaryLight },
  postsText: { fontSize: 14, fontFamily: font.medium, color: colors.primary },
  btn: { minWidth: 112 },
});
