import { router } from 'expo-router';
import { LayoutDashboard, LogOut } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { ItemCard } from '@/components/item-card';
import { Screen } from '@/components/screen';
import { useQuery } from '@/hooks/use-query';
import { myItems } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { font, colors, radius } from '@/theme';

export default function ProfileScreen() {
  const { profile, signOut } = useAuth();
  const { data } = useQuery(`mine|${profile?.id}`, () => (profile ? myItems(profile.id) : Promise.resolve([])));
  if (!profile) return null;

  const items = data ?? [];
  const returned = items.filter((i) => i.status === 'returned').length;
  const year = new Date(profile.created_at).getFullYear();

  return (
    <Screen>
      <Text style={styles.title}>Profili</Text>
      <View style={styles.card}>
        <Avatar name={profile.full_name} size={72} />
        <Text style={styles.name}>{profile.full_name}</Text>
        <Text style={styles.muted}>
          {profile.city ?? 'Kosovë'} · Anëtar/e që nga {year}
        </Text>
      </View>
      <View style={styles.stats}>
        <Stat value={items.length} label="Postime" />
        <Stat value={returned} label="Të kthyera" />
        <Stat value={items.filter((i) => i.status === 'pending').length} label="Në pritje" />
      </View>

      {profile.role === 'admin' && (
        <Button label="Hap panelin e adminit" icon={<LayoutDashboard size={18} color={colors.onPrimary} />} onPress={() => router.push('/admin')} />
      )}

      <Text style={styles.section}>Postimet e mia</Text>
      {items.length === 0 && <Text style={styles.muted}>Nuk ke postuar ende asgjë.</Text>}
      {items.map((i) => (
        <ItemCard key={i.id} item={i} showStatus onPress={() => router.push(`/item/${i.id}`)} />
      ))}

      <Button
        label="Dil nga llogaria"
        variant="secondary"
        icon={<LogOut size={18} color={colors.text} />}
        onPress={async () => {
          await signOut();
          router.replace('/login');
        }}
      />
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

const styles = StyleSheet.create({
  title: { fontSize: 24, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text },
  card: { alignItems: 'center', gap: 6, paddingVertical: 18, borderRadius: 18, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  name: { fontSize: 19, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text, marginTop: 4 },
  muted: { fontFamily: font.regular, fontSize: 13, color: colors.muted },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  statValue: { fontSize: 20, fontFamily: font.medium, letterSpacing: -0.4, color: colors.primary },
  statLabel: { fontSize: 12, fontFamily: font.medium, color: colors.muted },
  section: { fontSize: 17, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text },
});
