import { router } from 'expo-router';
import { Ban, FileText, Pencil, UserPlus, UserRound } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { AdminPage, EmptyState, Panel, Row, SearchBox, Tabs, TrashButton } from '@/components/admin-ui';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Pill } from '@/components/tag';
import { UserForm, type UserFormResult } from '@/components/user-form';
import { useLayout } from '@/hooks/use-layout';
import { useQuery } from '@/hooks/use-query';
import { adminCreateUser, adminDeleteUser, adminUpdateUser, adminUsers, allItems, setBlocked } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate, timeAgo } from '@/lib/format';
import { confirm, notify } from '@/lib/notify';
import type { AdminUser } from '@/lib/types';
import { colors, font, ink } from '@/theme';
import { t } from '@/lib/i18n';

type Filter = 'all' | 'user' | 'admin' | 'blocked';

export default function AdminUsers() {
  const { profile: me } = useAuth();
  const { data, error, reload } = useQuery('admin-users', adminUsers);
  const items = useQuery('admin-items', allItems);
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [form, setForm] = useState<{ user?: AdminUser } | null>(null);
  const { wide } = useLayout();

  const all = data ?? [];
  const posts = new Map<string, number>();
  items.data?.forEach((i) => posts.set(i.owner_id, (posts.get(i.owner_id) ?? 0) + 1));
  const term = q.trim().toLowerCase();
  const shown = all
    .filter((p) => (filter === 'all' ? true : filter === 'blocked' ? p.is_blocked : p.role === filter))
    .filter((p) => !term || [p.full_name, p.city ?? '', p.email ?? ''].some((t) => t.toLowerCase().includes(term)));

  async function toggle(p: AdminUser, blocked: boolean) {
    try {
      await setBlocked(p.id, blocked);
      reload();
      notify(blocked ? `${p.full_name} u bllokua` : `${p.full_name} u zhbllokua`, undefined, 'success', blocked ? { label: t('Zhbëj'), onPress: () => toggle(p, false) } : undefined);
    } catch (e) {
      notify(t('Veprimi dështoi'), (e as Error).message, 'error');
    }
  }

  async function save(v: UserFormResult) {
    if (form?.user) {
      await adminUpdateUser(form.user.id, v);
      notify(t('Ndryshimet u ruajtën'), undefined, 'success');
    } else {
      await adminCreateUser({ ...v, email: v.email ?? '', password: v.password ?? '' });
      notify(t('Llogaria e {name} u krijua', { name: v.full_name }), t('Mund të hyjë me {email}.', { email: v.email ?? '' }), 'success');
    }
    setForm(null);
    reload();
  }

  const remove = (p: AdminUser) => {
    const n = posts.get(p.id) ?? 0;
    confirm(
      t('Fshi llogarinë e {name}?', { name: p.full_name }),
      n ? t('Fshihen llogaria, {n} postime, bisedat dhe mesazhet e tij. Kjo nuk kthehet mbrapsht. Nëse vetëm do ta ndalosh, përdor Blloko.', { n }) : t('Fshihen llogaria, bisedat dhe mesazhet e tij. Kjo nuk kthehet mbrapsht. Nëse vetëm do ta ndalosh, përdor Blloko.'),
      async () => {
        try {
          await adminDeleteUser(p.id);
          reload();
          items.reload();
          notify(t('Llogaria u fshi'), undefined, 'success');
        } catch (e) {
          notify(t('Fshirja dështoi'), (e as Error).message, 'error');
        }
      },
      t('Fshi llogarinë'),
    );
  };

  const block = (p: AdminUser) =>
    confirm(`Blloko ${p.full_name}?`, t('Nuk mund të postojë as të shkruajë mesazhe derisa ta zhbllokosh. Postimet e tij mbeten; i heq nga faqja Postimet nëse duhet.'), () => toggle(p, true), t('Blloko'));

  return (
    <AdminPage
      title={t('Përdoruesit')}
      subtitle={t('{n} llogari gjithsej.', { n: all.length })}
      right={<Button icon={<UserPlus size={18} color={colors.onPrimary} />} label={t('Shto përdorues')} onPress={() => setForm({})} />}>
      <View style={[styles.controls, wide && { flexDirection: 'row', alignItems: 'center' }]}>
        <View style={wide ? { flex: 1, maxWidth: 420 } : undefined}>
          <SearchBox value={q} onChange={setQ} placeholder={t('Kërko emër, email ose qytet')} />
        </View>
        <Tabs
          label={t('Filtro përdoruesit')}
          value={filter}
          onChange={setFilter}
          tabs={[
            { key: 'all', label: t('Të gjithë'), count: all.length },
            { key: 'user', label: t('Përdorues'), count: all.filter((p) => p.role === 'user').length },
            { key: 'admin', label: t('Admin'), count: all.filter((p) => p.role === 'admin').length },
            { key: 'blocked', label: t('Të bllokuar'), count: all.filter((p) => p.is_blocked).length },
          ]}
        />
      </View>

      <Panel title={`${shown.length} ${shown.length === 1 ? t('përdorues') : t('përdorues')}`}>
        {error && <EmptyState icon={<UserRound size={22} color={colors.lost} />} title={t('Lista nuk u ngarkua')} text={error} />}
        {data && shown.length === 0 && <EmptyState icon={<UserRound size={22} color={colors.primary} />} title={t('Askush nuk përputhet')} text={t('Provo një emër tjetër ose hiq filtrin.')} />}
        {shown.map((p) => {
          const n = posts.get(p.id) ?? 0;
          const self = p.id === me?.id;
          return (
            <Row key={p.id}>
              <Avatar name={p.full_name} size={40} />
              <View style={styles.info}>
                <View style={styles.nameRow}>
                  <Text style={styles.name}>{p.full_name}</Text>
                  {self && <Pill label={t('Ti')} bg={colors.bg} color={colors.muted} />}
                  {p.role === 'admin' && <Pill label={t('Admin')} bg={colors.primaryLight} color={colors.primary} />}
                  {p.is_blocked && <Pill label={t('Bllokuar')} bg={colors.lostBg} color={colors.lost} />}
                </View>
                {!!p.email && <Text style={styles.email} numberOfLines={1}>{p.email}</Text>}
                <Text style={styles.muted} numberOfLines={1}>
                  {p.city ?? t('Pa qytet')} · u regjistrua {formatDate(p.created_at).split(',')[0]}
                  {p.last_sign_in_at ? ` · hyri ${timeAgo(p.last_sign_in_at)}` : ''}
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
                    {n} {n === 1 ? t('postim') : t('postime')}
                  </Text>
                </Pressable>
                <Pressable aria-label={`Ndrysho ${p.full_name}`} onPress={() => setForm({ user: p })} style={(s: PressableStateCallbackType & { hovered?: boolean }) => [styles.iconBtn, s.hovered && styles.iconBtnHover]}>
                  <Pencil size={16} color={colors.text} />
                </Pressable>
                {p.role !== 'admin' &&
                  (p.is_blocked ? (
                    <Button small variant="secondary" label={t('Zhblloko')} onPress={() => toggle(p, false)} style={styles.btn} />
                  ) : (
                    <Button small variant="dangerOutline" icon={<Ban size={15} color={colors.lost} />} label={t('Blloko')} onPress={() => block(p)} style={styles.btn} />
                  ))}
                {p.role === 'admin' && <View style={styles.btn} />}
                {p.role !== 'admin' && !self ? <TrashButton label={t('Fshi llogarinë e {name}', { name: p.full_name })} onPress={() => remove(p)} /> : <View style={{ width: 44 }} />}
              </View>
            </Row>
          );
        })}
      </Panel>
      {form && <UserForm user={form.user} self={form.user?.id === me?.id} onSubmit={save} onClose={() => setForm(null)} />}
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
  email: { fontSize: 14, fontFamily: font.regular, color: colors.text },
  iconBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: ink(0.12), alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  iconBtnHover: { backgroundColor: colors.bg },
});
