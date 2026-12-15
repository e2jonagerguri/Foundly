import { Redirect, Slot, router, usePathname } from 'expo-router';
import { FileText, Flag, LayoutDashboard, LifeBuoy, LogOut, Smartphone, Users } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LogoLink } from '@/components/brand';
import { Button } from '@/components/button';
import { TopNav } from '@/components/top-nav';
import { useLayout } from '@/hooks/use-layout';
import { useQuery } from '@/hooks/use-query';
import { adminSupportRequests } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { colors, font, ink } from '@/theme';
import { t } from '@/lib/i18n';

type Hover = PressableStateCallbackType & { hovered?: boolean };

const NAV = [
  { href: '/admin', label: t('Paneli'), icon: LayoutDashboard },
  { href: '/admin/posts', label: t('Postimet'), icon: FileText },
  { href: '/admin/reports', label: t('Raportimet'), icon: Flag },
  { href: '/admin/users', label: t('Përdoruesit'), icon: Users },
  { href: '/admin/help', label: t('Ndihma'), icon: LifeBuoy },
] as const;

/** Admin area: only accounts with role "admin" get in. The database enforces the same rule. */
export default function AdminLayout() {
  const { ready, profile, signOut } = useAuth();
  const path = usePathname();
  const { wide } = useLayout();
  const isAdmin = profile?.role === 'admin';
  // open help requests, shown as a number on "Ndihma"
  const help = useQuery(`admin-support|${isAdmin}|${path}`, () => (isAdmin ? adminSupportRequests().catch(() => []) : Promise.resolve([])));
  const openHelp = (help.data ?? []).filter((r) => r.status === 'open').length;

  if (!ready) return null;
  if (!profile) return <Redirect href="/login" />;
  if (profile.role !== 'admin') return <Redirect href="/home" />;

  const logout = async () => {
    await signOut();
    router.replace('/login');
  };

  const items = NAV.map((n) => {
    const on = path === n.href;
    const Icon = n.icon;
    return (
      <NavItem key={n.href} label={n.label} on={on} compact={!wide} onPress={() => router.push(n.href)} icon={<Icon size={20} color={on ? colors.primary : colors.text} />} />
    );
  });
  const extra = [
    <NavItem key="app" label={t('Shiko aplikacionin')} compact={!wide} onPress={() => router.push('/home')} icon={<Smartphone size={20} color={colors.text} />} />,
    <NavItem key="out" label={t('Dil')} compact={!wide} onPress={logout} icon={<LogOut size={20} color={colors.text} />} />,
  ];

  if (!wide) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.topBar}>
          <LogoLink to="/admin" size={20} />
          <Text style={styles.badge}>{t('Admin')}</Text>
        </View>
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.topNav}>
            {items}
            {extra}
          </ScrollView>
        </View>
        <View style={{ flex: 1 }}>
          <Slot />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.safe}>
      <TopNav
        home="/admin"
        badge="Admin"
        links={NAV.map((n) => ({ key: n.href, label: n.label, on: path === n.href, badge: n.href === '/admin/help' ? openHelp : 0, onPress: () => router.push(n.href) }))}
        right={
          <>
            <Button small variant="secondary" icon={<Smartphone size={16} color={colors.text} />} label={t('Shiko aplikacionin')} onPress={() => router.push('/home')} />
            <Button small variant="secondary" icon={<LogOut size={16} color={colors.text} />} label={t('Dil')} onPress={logout} />
          </>
        }
      />
      <View style={{ flex: 1 }}>
        <Slot />
      </View>
    </View>
  );
}

function NavItem({ label, icon, onPress, on, compact }: { label: string; icon: ReactNode; onPress: () => void; on?: boolean; compact: boolean }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={(s: Hover) => [styles.navItem, compact && styles.navCompact, on && styles.navOn, !on && s.hovered && styles.navHover]}>
      {icon}
      <Text style={[styles.navText, on && styles.navTextOn]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  row: { flex: 1, flexDirection: 'row', backgroundColor: colors.bg },
  sidebar: { width: 252, padding: 16, paddingTop: 24, gap: 4, backgroundColor: colors.card, borderRightWidth: 1, borderRightColor: ink(0.08) },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 8, paddingBottom: 24 },
  badge: { fontSize: 12, fontFamily: font.medium, color: colors.primary, backgroundColor: colors.primaryLight, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99, overflow: 'hidden' },
  navItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, minHeight: 44, borderRadius: 12 },
  navCompact: { borderWidth: 1, borderColor: ink(0.10), backgroundColor: colors.card, borderRadius: 99, paddingVertical: 0, paddingHorizontal: 16, minHeight: 44 },
  navHover: { backgroundColor: colors.hover },
  navOn: { backgroundColor: colors.primaryLight, borderColor: colors.primaryLight },
  navText: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  navTextOn: { color: colors.primary },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 12 },
  topNav: { gap: 8, padding: 12, paddingHorizontal: 16 },
  me: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, marginTop: 8, borderRadius: 14, backgroundColor: colors.bg },
  meName: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  meRole: { fontSize: 13, fontFamily: font.regular, color: colors.muted },
});
