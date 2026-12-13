import { router } from 'expo-router';
import { ChevronRight, LayoutDashboard, LogOut } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Ground } from '@/components/brand';
import { ItemCard } from '@/components/item-card';
import { PageHeader, Screen } from '@/components/screen';
import { useQuery } from '@/hooks/use-query';
import { myItems } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { colors, font, panel } from '@/theme';

type Hover = PressableStateCallbackType & { hovered?: boolean };

export default function ProfileScreen() {
  const { profile, signOut } = useAuth();
  const { data } = useQuery(`mine|${profile?.id}`, () => (profile ? myItems(profile.id) : Promise.resolve([])));
  if (!profile) return null;

  const items = data ?? [];
  const returned = items.filter((i) => i.status === 'returned').length;
  const pending = items.filter((i) => i.status === 'pending').length;
  const year = new Date(profile.created_at).getFullYear();

  return (
    <Screen>
      <PageHeader title="Profili" />
      <Ground style={styles.card}>
        <View style={styles.cardInner}>
          <Avatar name={profile.full_name} size={64} />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.name}>{profile.full_name}</Text>
            <Text style={styles.sub}>
              {profile.city ?? 'Kosovë'} · anëtar/e që nga {year}
            </Text>
            {profile.role === 'admin' && <Text style={styles.role}>Admin</Text>}
          </View>
        </View>
        <View style={styles.stats}>
          <Stat value={items.length} label="Postime" />
          <Stat value={pending} label="Në pritje" />
          <Stat value={returned} label="Të kthyera" />
        </View>
      </Ground>

      <Text style={styles.section} accessibilityRole="header">
        Postimet e mia
      </Text>
      {items.length === 0 && (
        <View style={styles.emptyBox}>
          <Text style={styles.sub}>Nuk ke postuar ende asgjë.</Text>
        </View>
      )}
      {items.map((i) => (
        <ItemCard key={i.id} item={i} showStatus onPress={() => router.push(`/item/${i.id}`)} />
      ))}

      <View style={styles.list}>
        {profile.role === 'admin' && (
          <Row icon={<LayoutDashboard size={20} color={colors.text} />} label="Paneli i adminit" onPress={() => router.push('/admin')} />
        )}
        <Row
          icon={<LogOut size={20} color={colors.lost} />}
          label="Dil nga llogaria"
          danger
          onPress={async () => {
            await signOut();
            router.replace('/login');
          }}
        />
      </View>
    </Screen>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Row({ icon, label, onPress, danger }: { icon: React.ReactNode; label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={(s: Hover) => [styles.row, s.hovered && { backgroundColor: '#F4F4F1' }]}>
      {icon}
      <Text style={[styles.rowText, danger && { color: colors.lost }]}>{label}</Text>
      <ChevronRight size={18} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24 },
  cardInner: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 20, paddingBottom: 14 },
  name: { fontSize: 22, fontFamily: font.medium, letterSpacing: -0.6, color: colors.text },
  sub: { fontSize: 14, fontFamily: font.regular, color: colors.muted },
  role: { alignSelf: 'flex-start', marginTop: 4, fontSize: 12, fontFamily: font.medium, color: colors.primary, backgroundColor: colors.card, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99, overflow: 'hidden' },
  stats: { flexDirection: 'row', gap: 8, padding: 12, paddingTop: 0 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.75)' },
  statValue: { fontSize: 24, fontFamily: font.medium, letterSpacing: -0.6, color: colors.text },
  statLabel: { fontSize: 13, fontFamily: font.regular, color: colors.muted },
  section: { fontSize: 19, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text, marginTop: 6 },
  emptyBox: { ...panel, padding: 18 },
  list: { ...panel, overflow: 'hidden', marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 15 },
  rowText: { flex: 1, fontSize: 16, fontFamily: font.medium, color: colors.text },
});
