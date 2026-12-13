import { router } from 'expo-router';
import { ChevronDown, MapPin, Plus, Search } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ground, Logo } from '@/components/brand';
import { Button } from '@/components/button';
import { Chip, Segmented } from '@/components/form';
import { ItemCard } from '@/components/item-card';
import { useQuery } from '@/hooks/use-query';
import { listItems } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { ItemKind } from '@/lib/types';
import { CITIES, colors, font, panel } from '@/theme';

type Filter = 'all' | ItemKind;

export default function HomeScreen() {
  const { profile } = useAuth();
  const [kind, setKind] = useState<Filter>('all');
  const [city, setCity] = useState<string | null>(null);
  const [cityOpen, setCityOpen] = useState(false);
  const [q, setQ] = useState('');
  const [focused, setFocused] = useState(false);

  const { data, error, loading } = useQuery(`${kind}|${city}|${q}`, () =>
    listItems({ kind: kind === 'all' ? undefined : kind, city: city ?? undefined, q }),
  );
  const firstName = profile?.full_name.split(' ')[0];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.wrap}>
        <FlatList
          data={data ?? []}
          keyExtractor={(i) => String(i.id)}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View style={styles.head}>
              <View style={styles.top}>
                <Logo size={22} />
                <Pressable style={styles.city} onPress={() => setCityOpen((o) => !o)} accessibilityRole="button" accessibilityLabel={`Qyteti: ${city ?? 'Gjithë Kosova'}`}>
                  <MapPin size={15} color={colors.text} />
                  <Text style={styles.cityText}>{city ?? 'Gjithë Kosova'}</Text>
                  <ChevronDown size={15} color={colors.text} />
                </Pressable>
              </View>
              {cityOpen && (
                <View style={styles.chips}>
                  <Chip label="Gjithë Kosova" selected={!city} onPress={() => { setCity(null); setCityOpen(false); }} />
                  {CITIES.map((c) => (
                    <Chip key={c} label={c} selected={city === c} onPress={() => { setCity(c); setCityOpen(false); }} />
                  ))}
                </View>
              )}

              <Ground style={styles.welcome}>
                <View style={styles.welcomeInner}>
                  <Text style={styles.welcomeTitle}>{firstName ? `Përshëndetje, ${firstName}` : 'Përshëndetje'}</Text>
                  <Text style={styles.welcomeText}>Ke humbur apo ke gjetur diçka? Postimi del pasi ta kontrollojë një admin.</Text>
                  <Button small label="Posto një send" icon={<Plus size={16} color={colors.onPrimary} />} onPress={() => router.push('/post')} style={{ alignSelf: 'flex-start' }} />
                </View>
              </Ground>

              <View style={[styles.search, focused && styles.searchFocus]}>
                <Search size={20} color={colors.muted} />
                <TextInput
                  value={q}
                  onChangeText={setQ}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  placeholder="Kërko sende, kafshë, dokumente…"
                  placeholderTextColor={colors.muted}
                  accessibilityLabel="Kërko postimet"
                  style={styles.searchInput}
                />
              </View>
              <Segmented<Filter>
                value={kind}
                onChange={setKind}
                options={[
                  { value: 'all', label: 'Të gjitha' },
                  { value: 'lost', label: 'Të humbura' },
                  { value: 'found', label: 'Të gjetura' },
                ]}
              />
              <Text style={styles.section} accessibilityRole="header">
                Postimet e fundit
              </Text>
              {loading && <ActivityIndicator color={colors.primary} />}
              {error && <Text style={styles.error}>Nuk u ngarkuan postimet: {error}</Text>}
            </View>
          }
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          renderItem={({ item }) => <ItemCard item={item} onPress={() => router.push(`/item/${item.id}`)} />}
          ListEmptyComponent={
            !loading && !error ? (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>Asnjë postim këtu</Text>
                <Text style={styles.emptyText}>Provo një fjalë tjetër, një qytet tjetër, ose posto vetë sendin.</Text>
              </View>
            ) : undefined
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  wrap: { flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center' },
  list: { padding: 20, paddingBottom: 32 },
  head: { gap: 16, marginBottom: 14 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  city: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(43,47,54,0.10)' },
  cityText: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  welcome: { borderRadius: 24 },
  welcomeInner: { padding: 20, gap: 10 },
  welcomeTitle: { fontSize: 26, lineHeight: 30, fontFamily: font.medium, letterSpacing: -0.8, color: colors.text },
  welcomeText: { fontSize: 15, lineHeight: 21, fontFamily: font.regular, color: colors.text, maxWidth: 380, marginBottom: 4 },
  search: { ...panel, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18 },
  searchFocus: { borderColor: colors.primary, boxShadow: '0 0 0 3px rgba(47,127,116,0.18)' },
  searchInput: { flex: 1, paddingVertical: 14, fontFamily: font.regular, fontSize: 16, color: colors.text, outlineStyle: 'none' } as object,
  section: { fontSize: 19, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text, marginTop: 6 },
  empty: { ...panel, alignItems: 'center', padding: 24, gap: 6 },
  emptyTitle: { fontSize: 17, fontFamily: font.medium, color: colors.text },
  emptyText: { fontSize: 15, fontFamily: font.regular, color: colors.muted, textAlign: 'center' },
  error: { color: colors.lost, fontFamily: font.regular, fontSize: 15 },
});
