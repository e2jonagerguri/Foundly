import { router } from 'expo-router';
import { ChevronDown, MapPin, Plus, Search } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ground, LogoLink } from '@/components/brand';
import { Button } from '@/components/button';
import { CityPicker } from '@/components/city-picker';
import { Segmented } from '@/components/form';
import { ItemCard } from '@/components/item-card';
import { useQuery } from '@/hooks/use-query';
import { listItems } from '@/lib/api';
import { useLayout } from '@/hooks/use-layout';
import { useAuth } from '@/lib/auth';
import type { ItemKind } from '@/lib/types';
import { colors, font, ink, panel, tint } from '@/theme';
import { t, useT } from '@/lib/i18n';

type Filter = 'all' | ItemKind;

export default function HomeScreen() {
  const { profile } = useAuth();
  useT();
  const [kind, setKind] = useState<Filter>('all');
  const [city, setCity] = useState<string | null>(null);
  const [cityOpen, setCityOpen] = useState(false);
  const [q, setQ] = useState('');
  const [focused, setFocused] = useState(false);

  const { data, error, loading } = useQuery(`${kind}|${city}|${q}`, () => listItems({ kind: kind === 'all' ? undefined : kind, city: city ?? undefined, q }));
  const firstName = profile?.full_name.split(' ')[0];
  const { wide, tablet, pad, cols, inner } = useLayout();
  const cardW = Math.floor((inner - 16 * (cols - 1)) / cols);

  const cityButton = (
    <Pressable style={styles.city} onPress={() => setCityOpen((o) => !o)} accessibilityRole="button" accessibilityLabel={t('Qyteti: {city}', { city: city ?? t('Gjithë Kosova') })}>
      <MapPin size={15} color={colors.text} />
      <Text style={styles.cityText}>{city ?? t('Gjithë Kosova')}</Text>
      <ChevronDown size={15} color={colors.text} />
    </Pressable>
  );
  const cityChips = cityOpen && (
    <View style={styles.cityPanel}>
      <CityPicker
        label={t('Shfaq postimet nga')}
        allowAll
        value={city}
        onChange={(c) => {
          setCity(c);
          setCityOpen(false);
        }}
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.wrap}>
        <FlatList
          key={`cols-${cols}`}
          numColumns={cols}
          columnWrapperStyle={cols > 1 ? { gap: 16 } : undefined}
          data={data ?? []}
          keyExtractor={(i) => String(i.id)}
          contentContainerStyle={[styles.list, { paddingHorizontal: pad }, wide && { paddingTop: 40 }]}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View style={styles.head}>
              {!wide && (
                <View style={styles.top}>
                  <LogoLink to="/home" size={22} />
                  {cityButton}
                </View>
              )}
              {!wide && cityChips}

              <Ground style={styles.welcome}>
                <View style={styles.welcomeInner}>
                  <Text style={styles.welcomeTitle}>{firstName ? t('Përshëndetje, {name}', { name: firstName }) : t('Përshëndetje')}</Text>
                  <Text style={styles.welcomeText}>{t('Ke humbur apo ke gjetur diçka? Postimi del pasi ta kontrollojë një admin.')}</Text>
                  <Button
                    small
                    label={t('Posto një send')}
                    icon={<Plus size={16} color={colors.onPrimary} />}
                    onPress={() => router.push('/post')}
                    style={{ alignSelf: 'flex-start' }}
                  />
                </View>
              </Ground>

              <View style={wide || tablet ? styles.filterRow : styles.filterCol}>
                <View style={[styles.searchField, (wide || tablet) && { flex: 1 }]}>
                  <Text nativeID="home-search-label" style={styles.searchLabel}>
                    {t('Kërko postimet')}
                  </Text>
                  <View>
                    <TextInput
                      value={q}
                      onChangeText={setQ}
                      onFocus={() => setFocused(true)}
                      onBlur={() => setFocused(false)}
                      placeholder={t('Sende, kafshë, dokumente…')}
                      placeholderTextColor={colors.muted}
                      aria-labelledby="home-search-label"
                      style={[styles.searchInput, focused && styles.searchFocus]}
                    />
                    <View style={styles.searchIcon} pointerEvents="none">
                      <Search size={20} color={colors.muted} />
                    </View>
                  </View>
                </View>
                {wide && cityButton}
                <View style={wide ? { width: 420 } : tablet ? { width: 320 } : undefined}>
                  <Segmented<Filter>
                    value={kind}
                    onChange={setKind}
                    options={[
                      { value: 'all', label: t('Të gjitha') },
                      { value: 'lost', label: t('Të humbura') },
                      { value: 'found', label: t('Të gjetura') },
                    ]}
                  />
                </View>
              </View>
              {wide && cityChips}
              <Text style={styles.section} accessibilityRole="header">
                {t('Postimet e fundit')}
              </Text>
              {loading && <ActivityIndicator color={colors.primary} />}
              {error && <Text style={styles.error}>{t('Nuk u ngarkuan postimet: {error}', { error })}</Text>}
            </View>
          }
          ItemSeparatorComponent={() => <View style={{ height: cols > 1 ? 16 : 12 }} />}
          renderItem={({ item }) => (
            <View style={cols > 1 ? { width: cardW } : { flex: 1 }}>
              <ItemCard item={item} onPress={() => router.push(`/item/${item.id}`)} />
            </View>
          )}
          ListEmptyComponent={
            !loading && !error ? (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>{t('Asnjë postim këtu')}</Text>
                <Text style={styles.emptyText}>{t('Provo një fjalë tjetër, një qytet tjetër, ose posto vetë sendin.')}</Text>
              </View>
            ) : undefined
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  cityPanel: { ...panel, padding: 16, borderRadius: 20 },
  safe: { flex: 1, backgroundColor: colors.bg },
  wrap: { flex: 1, width: '100%' },
  list: { padding: 20, paddingBottom: 32 },
  head: { gap: 16, marginBottom: 14 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  city: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    minHeight: 44,
    borderRadius: 99,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: ink(0.10),
  },
  cityText: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  welcome: { borderRadius: 24 },
  welcomeInner: { padding: 20, gap: 10 },
  welcomeTitle: { fontSize: 26, lineHeight: 30, fontFamily: font.medium, letterSpacing: -0.8, color: colors.text },
  welcomeText: { fontSize: 15, lineHeight: 21, fontFamily: font.regular, color: colors.text, maxWidth: 380, marginBottom: 4 },
  searchField: { gap: 8 },
  filterCol: { gap: 16 },
  filterRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 16 },
  searchLabel: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  searchIcon: { position: 'absolute', left: 18, top: 0, bottom: 0, justifyContent: 'center' },
  searchFocus: { borderColor: colors.primary, boxShadow: `0 0 0 3px ${tint(0.18)}` } as object,
  searchInput: {
    ...panel,
    borderRadius: 999,
    paddingVertical: 14,
    paddingLeft: 50,
    paddingRight: 18,
    fontFamily: font.regular,
    fontSize: 16,
    color: colors.text,
    outlineStyle: 'none',
  } as object,
  section: { fontSize: 19, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text, marginTop: 6 },
  empty: { ...panel, alignItems: 'center', padding: 24, gap: 6 },
  emptyTitle: { fontSize: 17, fontFamily: font.medium, color: colors.text },
  emptyText: { fontSize: 15, fontFamily: font.regular, color: colors.muted, textAlign: 'center' },
  error: { color: colors.lost, fontFamily: font.regular, fontSize: 15 },
});
