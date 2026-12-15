import { router } from 'expo-router';
import { ChevronRight, LayoutDashboard, LogOut, MapPin, MessageSquare, PackageSearch, Pencil, Plus, Settings, ShieldCheck, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { Tabs } from '@/components/admin-ui';
import { Avatar } from '@/components/avatar';
import { Ground } from '@/components/brand';
import { Button } from '@/components/button';
import { ItemCard } from '@/components/item-card';
import { OwnerActions } from '@/components/owner-actions';
import { Screen } from '@/components/screen';
import { useConversations } from '@/hooks/use-conversations';
import { useLayout } from '@/hooks/use-layout';
import { useQuery } from '@/hooks/use-query';
import { myItems } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { monthYear } from '@/lib/format';
import { useT } from '@/lib/i18n';
import type { ItemStatus } from '@/lib/types';
import { colors, font, ink, panel } from '@/theme';

type Hover = PressableStateCallbackType & { hovered?: boolean };
type Tab = 'all' | ItemStatus;

export default function ProfileScreen() {
  const t = useT();
  const { profile, signOut } = useAuth();
  const { unread } = useConversations();
  const { wide, tablet } = useLayout();
  const [tab, setTab] = useState<Tab>('all');
  const { data, reload } = useQuery(`mine|${profile?.id}`, () => (profile ? myItems(profile.id) : Promise.resolve([])));
  if (!profile) return null;

  const items = data ?? [];
  const count = (s: ItemStatus) => items.filter((i) => i.status === s).length;
  const shown = items.filter((i) => tab === 'all' || i.status === tab);
  const rejected = count('rejected');
  const two = wide || tablet;

  const logout = async () => {
    await signOut();
    router.replace('/login');
  };

  const hero = (
    <Ground style={styles.hero}>
      <View style={[styles.heroInner, !two && { flexDirection: 'column', alignItems: 'flex-start' }]}>
        <View style={styles.avatarRing}>
          <Avatar name={profile.full_name} size={two ? 84 : 72} />
        </View>
        <View style={{ flex: 1, gap: 6, minWidth: 0 }}>
          <View style={styles.nameRow}>
            <Text style={styles.name} accessibilityRole="header">
              {profile.full_name}
            </Text>
            {profile.role === 'admin' && <Text style={styles.badge}>{t('Admin')}</Text>}
          </View>
          <View style={styles.metaRow}>
            <MapPin size={14} color={colors.textSoft} />
            <Text style={styles.meta}>
              {profile.city ?? t('Kosovë')} · {t('Anëtar/e që nga {date}', { date: monthYear(profile.created_at) })}
            </Text>
          </View>
          <View style={styles.facts}>
            <Fact n={items.length} label={t('postime gjithsej')} />
            {count('pending') > 0 && <Fact n={count('pending')} label={t('presin miratimin')} />}
            <Fact n={count('returned')} label={t('sende u kthyen')} good />
          </View>
        </View>
        <View style={[styles.heroActions, !two && { alignSelf: 'stretch' }]}>
          <Button variant="secondary" label={t('Ndrysho profilin')} icon={<Pencil size={16} color={colors.text} />} onPress={() => router.push('/settings')} style={!two ? { flex: 1 } : undefined} />
          <IconButton icon={Settings} label={t('Cilësimet')} onPress={() => router.push('/settings')} />
        </View>
      </View>
    </Ground>
  );

  const posts = (
    <View style={{ gap: 14, flex: 1, minWidth: 0 }}>
      <View style={styles.sectionRow}>
        <Text style={styles.section} accessibilityRole="header">
          {t('Postimet e mia')}
        </Text>
        <Button small label={t('Posto një send')} icon={<Plus size={16} color={colors.onPrimary} />} onPress={() => router.push('/post')} />
      </View>
      {items.length > 0 && (
        <Tabs
          label={t('Postimet e mia')}
          value={tab}
          onChange={setTab}
          tabs={[
            { key: 'all', label: t('Të gjitha'), count: items.length },
            { key: 'approved', label: t('Aktive'), count: count('approved') },
            { key: 'pending', label: t('Në pritje'), count: count('pending') },
            { key: 'returned', label: t('U kthyen'), count: count('returned') },
            ...(count('closed') ? [{ key: 'closed' as Tab, label: t('Mbyllur'), count: count('closed') }] : []),
            ...(rejected ? [{ key: 'rejected' as Tab, label: t('Jo publike'), count: rejected }] : []),
          ]}
        />
      )}
      {data && items.length === 0 && (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <PackageSearch size={26} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>{t('Asnjë postim këtu ende')}</Text>
          <Text style={styles.emptyText}>{t('Kur poston një send që ke humbur ose gjetur, e sheh këtu dhe e ndjek deri sa të kthehet.')}</Text>
          <Button label={t('Posto një send')} icon={<Plus size={16} color={colors.onPrimary} />} onPress={() => router.push('/post')} />
        </View>
      )}
      {items.length > 0 && shown.length === 0 && <Text style={styles.none}>{t('Asnjë postim në këtë grup.')}</Text>}
      <View style={styles.grid}>
        {shown.map((i) => (
          <View key={i.id} style={wide ? styles.cell2 : styles.cell1}>
            <ItemCard item={i} showStatus onPress={() => router.push(`/item/${i.id}`)} />
            <OwnerActions item={i} variant="compact" onChanged={reload} onDeleted={reload} />
          </View>
        ))}
      </View>
    </View>
  );

  const menu = (
    <View style={[styles.menu, wide && { width: 340 }]}>
      <MenuRow icon={MessageSquare} label={t('Mesazhet')} sub={t('Bisedat për sendet e tua')} badge={unread} onPress={() => router.push('/messages')} />
      <MenuRow icon={Settings} label={t('Cilësimet')} sub={t('Llogaria, fjalëkalimi, pamja dhe gjuha')} onPress={() => router.push('/settings')} />
      <MenuRow icon={ShieldCheck} label={t('Siguria dhe ndihma')} sub={t('Lista para takimit, numrat e emergjencës dhe ndihma nga ekipi')} onPress={() => router.push('/help')} />
      {profile.role === 'admin' && <MenuRow icon={LayoutDashboard} label={t('Paneli i adminit')} sub={t('Miratime, raportime dhe përdorues')} onPress={() => router.push('/admin')} />}
      <MenuRow icon={LogOut} label={t('Dil nga llogaria')} danger onPress={logout} />
    </View>
  );

  return (
    <Screen>
      {hero}
      {wide ? (
        <View style={styles.cols}>
          {posts}
          {menu}
        </View>
      ) : (
        <>
          {posts}
          {menu}
        </>
      )}
    </Screen>
  );
}

function Fact({ n, label, good }: { n: number; label: string; good?: boolean }) {
  return (
    <View style={styles.fact}>
      <Text style={[styles.factN, good && n > 0 && { color: colors.found }]}>{n}</Text>
      <Text style={styles.factLabel}>{label}</Text>
    </View>
  );
}

function IconButton({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  return (
    <Pressable aria-label={label} onPress={onPress} style={(s: Hover) => [styles.iconBtn, s.hovered && { backgroundColor: colors.borderHover }]}>
      <Icon size={18} color={colors.text} />
    </Pressable>
  );
}

function MenuRow({ icon: Icon, label, sub, onPress, danger, badge }: { icon: LucideIcon; label: string; sub?: string; onPress: () => void; danger?: boolean; badge?: number }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={(s: Hover) => [styles.row, s.hovered && { backgroundColor: colors.surfaceHover }]}>
      <View style={[styles.rowIcon, danger && { backgroundColor: colors.lostBg }]}>
        <Icon size={18} color={danger ? colors.lost : colors.text} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.rowText, danger && { color: colors.lost }]}>{label}</Text>
        {!!sub && <Text style={styles.rowSub}>{sub}</Text>}
      </View>
      {!!badge && (
        <View style={styles.rowBadge}>
          <Text style={styles.rowBadgeText}>{badge}</Text>
        </View>
      )}
      {!danger && <ChevronRight size={18} color={colors.muted} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 24 },
  heroInner: { flexDirection: 'row', alignItems: 'center', gap: 20, padding: 24 },
  avatarRing: { padding: 4, borderRadius: 999, backgroundColor: colors.card },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  name: { fontSize: 28, lineHeight: 32, fontFamily: font.medium, letterSpacing: -0.8, color: colors.text },
  badge: { fontSize: 12, fontFamily: font.medium, color: colors.primary, backgroundColor: colors.primaryLight, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99, overflow: 'hidden' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  meta: { fontSize: 14, fontFamily: font.regular, color: colors.textSoft },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  fact: { flexDirection: 'row', alignItems: 'baseline', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99, backgroundColor: colors.glassCard, borderWidth: 1, borderColor: ink(0.06) },
  factN: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  factLabel: { fontSize: 13, fontFamily: font.regular, color: colors.textSoft },
  heroActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  cols: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  section: { fontSize: 20, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  cell1: { width: '100%' },
  cell2: { flexGrow: 1, flexBasis: 300, maxWidth: '100%' },
  empty: { ...panel, alignItems: 'center', gap: 8, paddingVertical: 32, paddingHorizontal: 24, borderRadius: 20 },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  emptyTitle: { fontSize: 17, fontFamily: font.medium, color: colors.text, textAlign: 'center' },
  emptyText: { fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: colors.muted, textAlign: 'center', maxWidth: 380, marginBottom: 8 },
  none: { fontSize: 14, fontFamily: font.regular, color: colors.muted, paddingVertical: 8 },
  menu: { ...panel, borderRadius: 20, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: 1, borderTopColor: ink(0.05) },
  rowIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.hover, alignItems: 'center', justifyContent: 'center' },
  rowText: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  rowSub: { fontSize: 13, lineHeight: 18, fontFamily: font.regular, color: colors.muted },
  rowBadge: { minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: 11, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  rowBadgeText: { fontSize: 12, fontFamily: font.medium, color: colors.onPrimary },
});
