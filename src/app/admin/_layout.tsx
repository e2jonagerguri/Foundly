import { Redirect, Slot, router, usePathname } from 'expo-router';
import { Flag, LayoutDashboard, LogOut, Smartphone, Users } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type PressableStateCallbackType } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Logo } from '@/components/brand';
import { useAuth } from '@/lib/auth';
import { colors, font } from '@/theme';

type Hover = PressableStateCallbackType & { hovered?: boolean };

const NAV = [
  { href: '/admin', label: 'Paneli', icon: LayoutDashboard },
  { href: '/admin/reports', label: 'Raportimet', icon: Flag },
  { href: '/admin/users', label: 'Përdoruesit', icon: Users },
] as const;

/** Admin area: only accounts with role "admin" get in. The database enforces the same rule. */
export default function AdminLayout() {
  const { ready, profile, signOut } = useAuth();
  const path = usePathname();
  const { width } = useWindowDimensions();
  const wide = width >= 900;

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
    <NavItem key="app" label="Shiko aplikacionin" compact={!wide} onPress={() => router.push('/home')} icon={<Smartphone size={20} color={colors.text} />} />,
    <NavItem key="out" label="Dil" compact={!wide} onPress={logout} icon={<LogOut size={20} color={colors.text} />} />,
  ];

  if (!wide) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.topBar}>
          <Logo size={20} />
          <Text style={styles.badge}>Admin</Text>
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
    <View style={styles.row}>
      <View style={styles.sidebar}>
        <View style={styles.logo}>
          <Logo size={22} />
          <Text style={styles.badge}>Admin</Text>
        </View>
        {items}
        <View style={{ flex: 1 }} />
        {extra}
        <View style={styles.me}>
          <Avatar name={profile.full_name} size={34} />
          <View style={{ flex: 1 }}>
            <Text style={styles.meName}>{profile.full_name}</Text>
            <Text style={styles.meRole}>Admin</Text>
          </View>
        </View>
      </View>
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
  sidebar: { width: 252, padding: 16, paddingTop: 24, gap: 4, backgroundColor: colors.card, borderRightWidth: 1, borderRightColor: 'rgba(43,47,54,0.08)' },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 8, paddingBottom: 24 },
  badge: { fontSize: 12, fontFamily: font.medium, color: colors.primary, backgroundColor: colors.primaryLight, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99, overflow: 'hidden' },
  navItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 11, borderRadius: 12 },
  navCompact: { borderWidth: 1, borderColor: 'rgba(43,47,54,0.10)', backgroundColor: colors.card, borderRadius: 99, paddingVertical: 8 },
  navHover: { backgroundColor: '#F4F4F1' },
  navOn: { backgroundColor: colors.primaryLight, borderColor: colors.primaryLight },
  navText: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  navTextOn: { color: colors.primary },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 12 },
  topNav: { gap: 8, padding: 12, paddingHorizontal: 16 },
  me: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, marginTop: 8, borderRadius: 14, backgroundColor: colors.bg },
  meName: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  meRole: { fontSize: 13, fontFamily: font.regular, color: colors.muted },
});
