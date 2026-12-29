import { router } from 'expo-router';
import { ChevronRight, LayoutDashboard, LogOut, MapPin, MessageSquare, PackageSearch, Pencil, Plus, Settings, ShieldCheck, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type PressableStateCallbackType, Platform } from 'react-native';

import { cn } from '@/lib/cn';
import { Tabs } from '@/components/admin-ui';
import { Avatar } from '@/components/avatar';
import { Ground } from '@/components/brand';
import { Pager, usePaged } from '@/components/pager';
import { Button } from '@/components/button';
import { MyPostCard } from '@/components/my-post-card';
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
  const { unread, data: convs } = useConversations();
  const chats = convs ?? [];
  const { wide, tablet } = useLayout();
  const [tab, setTab] = useState<Tab>('all');
  const { data, reload } = useQuery(`mine|${profile?.id}`, () => (profile ? myItems(profile.id) : Promise.resolve([])));
  const items = data ?? [];
  const shown = items.filter((i) => tab === 'all' || i.status === tab);
  const paged = usePaged(shown, 12, tab);
  if (!profile) return null;

  const count = (s: ItemStatus) => items.filter((i) => i.status === s).length;
  const rejected = count('rejected');
  const two = wide || tablet;

  const logout = async () => {
    await signOut();
    router.replace('/login');
  };

  const hero = (
    <Ground style={styles.hero}>
      <View style={[styles.heroInner, !two && { flexDirection: 'column', alignItems: 'flex-start' }]}>
        <View className="p-1 rounded-full bg-card">
          <Avatar name={profile.full_name} size={two ? 84 : 72} />
        </View>
        <View style={{ flex: 1, gap: 6, minWidth: 0 }}>
          <View className="flex-row items-center gap-2.5 flex-wrap">
            <Text className="text-[28px] leading-[32px] font-strong tracking-[-0.8px] text-text" accessibilityRole="header">
              {profile.full_name}
            </Text>
            {profile.role === 'admin' && <Text className="text-[12px] font-strong text-primary bg-primary-light px-[9px] py-[3px] rounded-[99px] overflow-hidden">{t('Admin')}</Text>}
          </View>
          <View className="flex-row items-center gap-1.5">
            <MapPin size={14} color={colors.textSoft} />
            <Text className="text-[14px] font-body text-text-soft">
              {profile.city ?? t('Kosovë')} · {t('Anëtar/e që nga {date}', { date: monthYear(profile.created_at) })}
            </Text>
          </View>
          <View className="flex-row flex-wrap gap-2 mt-1.5">
            <Fact n={items.length} label={t('postime gjithsej')} />
            {count('pending') > 0 && <Fact n={count('pending')} label={t('presin miratimin')} />}
            <Fact n={count('returned')} label={t('sende u kthyen')} good />
          </View>
        </View>
        <View className="flex-row items-center gap-2" style={!two && { alignSelf: 'stretch' }}>
          <Button variant="secondary" label={t('Ndrysho profilin')} icon={<Pencil size={16} color={colors.text} />} onPress={() => router.push('/settings')} style={!two ? { flex: 1 } : undefined} />
          <IconButton icon={Settings} label={t('Cilësimet')} onPress={() => router.push('/settings')} />
        </View>
      </View>
    </Ground>
  );

  const posts = (
    <View style={{ gap: 14, flex: 1, minWidth: 0 }}>
      <View className="flex-row items-center justify-between gap-3">
        <Text className="text-[20px] font-strong tracking-[-0.4px] text-text" accessibilityRole="header">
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
        <View className="items-center gap-2 py-8 px-6 rounded-[20px]" style={styles.empty}>
          <View className="w-14 h-14 rounded-[28px] bg-primary-light items-center justify-center mb-1">
            <PackageSearch size={26} color={colors.primary} />
          </View>
          <Text className="text-[17px] font-strong text-text text-center">{t('Asnjë postim këtu ende')}</Text>
          <Text className="text-[14px] leading-[20px] font-body text-muted text-center max-w-[380px] mb-2">{t('Kur poston një send që ke humbur ose gjetur, e sheh këtu dhe e ndjek deri sa të kthehet.')}</Text>
          <Button label={t('Posto një send')} icon={<Plus size={16} color={colors.onPrimary} />} onPress={() => router.push('/post')} />
        </View>
      )}
      {items.length > 0 && shown.length === 0 && <Text className="text-[14px] font-body text-muted py-2">{t('Asnjë postim në këtë grup.')}</Text>}
      <View className="flex-row flex-wrap gap-3">
        {paged.items.map((i) => (
          // two equal columns on wide screens (the last card keeps its width), one on phones
          <View key={i.id} style={wide ? styles.half : styles.full}>
            <MyPostCard item={i} chats={chats.filter((c) => c.item_id === i.id)} onChanged={reload} />
          </View>
        ))}
      </View>
      <Pager page={paged.page} total={paged.total} size={paged.size} onChange={paged.setPage} compact={!wide} />
    </View>
  );

  const menu = (
    <View className="rounded-[20px] overflow-hidden" style={[styles.menu, wide && { width: 340 }]}>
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
        <View className="flex-row items-start gap-6">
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
    <View className="flex-row items-baseline gap-1.5 px-3 py-1.5 rounded-[99px] bg-glass-card border border-ink-6">
      <Text style={[styles.factN, good && n > 0 && { color: colors.found }]}>{n}</Text>
      <Text className="text-[13px] font-body text-text-soft">{label}</Text>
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
        {!!sub && <Text className="text-[13px] leading-[18px] font-body text-muted">{sub}</Text>}
      </View>
      {!!badge && (
        <View className="min-w-[22px] h-[22px] px-1.5 rounded-[11px] bg-primary items-center justify-center">
          <Text className="text-[12px] font-strong text-on-primary">{badge}</Text>
        </View>
      )}
      {!danger && <ChevronRight size={18} color={colors.muted} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  half: { width: Platform.OS === 'web' ? 'calc(50% - 6px)' : '48.5%', flexGrow: 0, flexShrink: 0 } as object,
  full: { width: '100%' },
  hero: { borderRadius: 24 },
  heroInner: { flexDirection: 'row', alignItems: 'center', gap: 20, padding: 24 },
  factN: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  iconBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  empty: { ...panel },
  menu: { ...panel },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: 1, borderTopColor: ink(0.05) },
  rowIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.hover, alignItems: 'center', justifyContent: 'center' },
  rowText: { fontSize: 15, fontFamily: font.medium, color: colors.text },
});
