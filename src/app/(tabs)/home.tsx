import { router } from 'expo-router';
import { ChevronDown, MapPin, Search } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Chip, Segmented } from '@/components/form';
import { ItemCard } from '@/components/item-card';
import { useQuery } from '@/hooks/use-query';
import { listItems } from '@/lib/api';
import type { ItemKind } from '@/lib/types';
import { font, CITIES, colors, radius } from '@/theme';

type Filter = 'all' | ItemKind;

export default function HomeScreen() {
  const [kind, setKind] = useState<Filter>('all');
  const [city, setCity] = useState<string | null>(null);
  const [cityOpen, setCityOpen] = useState(false);
  const [q, setQ] = useState('');

  const { data, error, loading } = useQuery(`${kind}|${city}|${q}`, () =>
    listItems({ kind: kind === 'all' ? undefined : kind, city: city ?? undefined, q }),
  );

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
              <View>
                <Text style={styles.brand}>Foundly</Text>
                <Pressable style={styles.city} onPress={() => setCityOpen((o) => !o)}>
                  <MapPin size={14} color={colors.muted} />
                  <Text style={styles.cityText}>{city ?? 'Gjithë Kosova'}</Text>
                  <ChevronDown size={14} color={colors.muted} />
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
              <View style={styles.search}>
                <Search size={20} color={colors.muted} />
                <TextInput
                  value={q}
                  onChangeText={setQ}
                  placeholder="Kërko sende, kafshë, dokumente…"
                  placeholderTextColor={colors.muted}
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
              <Text style={styles.section}>Postimet e fundit</Text>
              {loading && <ActivityIndicator color={colors.primary} />}
              {error && <Text style={styles.error}>Nuk u ngarkuan postimet: {error}</Text>}
            </View>
          }
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          renderItem={({ item }) => <ItemCard item={item} onPress={() => router.push(`/item/${item.id}`)} />}
          ListEmptyComponent={
            !loading && !error ? <Text style={styles.empty}>Asnjë postim nuk përputhet me kërkimin.</Text> : undefined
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
  head: { gap: 16, marginBottom: 12 },
  brand: { fontSize: 26, fontFamily: font.medium, letterSpacing: -0.4, color: colors.primary },
  city: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  cityText: { fontSize: 13, fontFamily: font.medium, color: colors.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, borderRadius: 14, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  searchInput: { flex: 1, paddingVertical: 14, fontFamily: font.regular, fontSize: 15, color: colors.text },
  section: { fontSize: 18, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text, marginTop: 4 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 24 },
  error: { color: colors.lost, borderRadius: radius.md },
});
