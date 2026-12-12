import { Redirect, Slot, router, usePathname } from 'expo-router';
import { Flag, LayoutDashboard, LogOut, Smartphone, Users } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { useAuth } from '@/lib/auth';
import { font, colors, radius } from '@/theme';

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

  const nav = NAV.map((n) => {
    const on = path === n.href;
    const Icon = n.icon;
    return (
      <Pressable key={n.href} onPress={() => router.push(n.href)} style={[styles.navItem, on && styles.navOn, !wide && styles.navCompact]}>
        <Icon size={20} color={on ? colors.primary : colors.muted} />
        <Text style={[styles.navText, on && styles.navTextOn]}>{n.label}</Text>
      </Pressable>
    );
  });

  const extra = (
    <>
      <NavButton label="Shiko aplikacionin" icon={<Smartphone size={20} color={colors.muted} />} onPress={() => router.push('/home')} compact={!wide} />
      <NavButton
        label="Dil"
        icon={<LogOut size={20} color={colors.muted} />}
        compact={!wide}
        onPress={async () => {
          await signOut();
          router.replace('/login');
        }}
      />
    </>
  );

  if (!wide) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.topNav}>
          {nav}
          {extra}
        </ScrollView>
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
          <Text style={styles.brand}>Foundly</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Admin</Text>
          </View>
        </View>
        {nav}
        <View style={{ flex: 1 }} />
        {extra}
        <View style={styles.me}>
          <Avatar name={profile.full_name} size={34} />
          <Text style={styles.meName}>{profile.full_name}</Text>
        </View>
      </View>
      <View style={{ flex: 1 }}>
        <Slot />
      </View>
    </View>
  );
}

function NavButton({ label, icon, onPress, compact }: { label: string; icon: ReactNode; onPress: () => void; compact: boolean }) {
  return (
    <Pressable onPress={onPress} style={[styles.navItem, compact && styles.navCompact]}>
      {icon}
      <Text style={styles.navText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  row: { flex: 1, flexDirection: 'row', backgroundColor: colors.bg },
  sidebar: { width: 248, padding: 16, paddingTop: 24, gap: 4, backgroundColor: colors.card, borderRightWidth: 1, borderRightColor: colors.border },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8, paddingBottom: 20 },
  brand: { fontSize: 22, fontFamily: font.medium, letterSpacing: -0.4, color: colors.primary },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: colors.primaryLight },
  badgeText: { fontSize: 11, fontFamily: font.medium, letterSpacing: -0.4, color: colors.primary },
  navItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10 },
  navCompact: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, borderRadius: radius.pill, paddingVertical: 8 },
  navOn: { backgroundColor: colors.primaryLight },
  navText: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  navTextOn: { fontFamily: font.medium, color: colors.primary },
  topNav: { gap: 8, padding: 12 },
  me: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, marginTop: 8, borderRadius: 10, borderWidth: 1, borderColor: colors.border },
  meName: { fontSize: 14, fontFamily: font.medium, color: colors.text },
});
