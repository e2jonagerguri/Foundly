import { router } from 'expo-router';
import { ChevronDown, MapPin, Plus, Search } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { cn } from '@/lib/cn';
import { Ground, LogoLink } from '@/components/brand';
import { Button } from '@/components/button';
import { CityPicker } from '@/components/city-picker';
import { Segmented } from '@/components/form';
import { ItemCard } from '@/components/item-card';
import { Pager } from '@/components/pager';
import { useQuery } from '@/hooks/use-query';
import { listItems } from '@/lib/api';
import { useLayout } from '@/hooks/use-layout';
import { useAuth } from '@/lib/auth';
import type { Item, ItemKind } from '@/lib/types';
import { colors, panel, tint } from '@/theme';
import { t, useT } from '@/lib/i18n';

type Filter = 'all' | ItemKind;
const PAGE_SIZE = 24; // divides evenly into 1, 2, 3 or 4 columns

export default function HomeScreen() {
  const { profile } = useAuth();
  useT();
  const [kind, setKind] = useState<Filter>('all');
  const [city, setCity] = useState<string | null>(null);
  const [cityOpen, setCityOpen] = useState(false);
  const [q, setQ] = useState('');
  const [focused, setFocused] = useState(false);

  const filterKey = `${kind}|${city}|${q}`;
  // the page belongs to one filter: a new filter or search starts again at page 1
  const [paging, setPaging] = useState({ key: filterKey, page: 1 });
  const page = paging.key === filterKey ? paging.page : 1;
  const setPage = (p: number) => setPaging({ key: filterKey, page: p });
  const { data: result, error, loading } = useQuery(`${filterKey}|p${page}`, () => listItems({ kind: kind === 'all' ? undefined : kind, city: city ?? undefined, q }, page, PAGE_SIZE));
  const data = result?.items;
  const list = useRef<FlatList<Item>>(null);
  const goTo = (p: number) => {
    setPage(p);
    list.current?.scrollToOffset({ offset: 0, animated: true });
  };
  const firstName = profile?.full_name.split(' ')[0];
  const { wide, tablet, pad, cols, inner } = useLayout();
  const cardW = Math.floor((inner - 16 * (cols - 1)) / cols);

  const cityButton = (
    <Pressable className="flex-row items-center gap-[5px] px-3.5 min-h-11 rounded-[99px] bg-card border border-ink-10" onPress={() => setCityOpen((o) => !o)} accessibilityRole="button" accessibilityLabel={t('Qyteti: {city}', { city: city ?? t('Gjithë Kosova') })}>
      <MapPin size={15} color={colors.text} />
      <Text className="text-[14px] font-strong text-text">{city ?? t('Gjithë Kosova')}</Text>
      <ChevronDown size={15} color={colors.text} />
    </Pressable>
  );
  const cityChips = cityOpen && (
    <View className="p-4 rounded-[20px]" style={styles.cityPanel}>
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
      <View className="flex-1 w-full">
        <FlatList
          ref={list}
          key={`cols-${cols}`}
          numColumns={cols}
          columnWrapperStyle={cols > 1 ? { gap: 16 } : undefined}
          data={data ?? []}
          keyExtractor={(i) => String(i.id)}
          contentContainerStyle={[styles.list, { paddingHorizontal: pad }, wide && { paddingTop: 40 }]}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View className="gap-4 mb-3.5">
              {!wide && (
                <View className="flex-row items-center justify-between">
                  <LogoLink to="/home" size={22} />
                  {cityButton}
                </View>
              )}
              {!wide && cityChips}

              <Ground style={styles.welcome}>
                <View className="p-5 gap-2.5">
                  <Text className="text-[26px] leading-[30px] font-strong tracking-[-0.8px] text-text">{firstName ? t('Përshëndetje, {name}', { name: firstName }) : t('Përshëndetje')}</Text>
                  <Text className="text-[15px] leading-[21px] font-body text-text max-w-[380px] mb-1">{t('Ke humbur apo ke gjetur diçka? Postimi del pasi ta kontrollojë një admin.')}</Text>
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
                <View className="gap-2" style={(wide || tablet) && { flex: 1 }}>
                  <Text nativeID="home-search-label" className="text-[14px] font-strong text-text">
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
                      className={cn('rounded-full py-3.5 pl-[50px] pr-[18px] font-body text-[16px] text-text', focused && 'border-primary')} style={[styles.searchInput, focused && styles.searchFocus]}
                    />
                    <View className="absolute left-[18px] top-0 bottom-0 justify-center" pointerEvents="none">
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
              <Text className="text-[19px] font-strong tracking-[-0.4px] text-text mt-1.5" accessibilityRole="header">
                {t('Postimet e fundit')}
              </Text>
              {loading && <ActivityIndicator color={colors.primary} />}
              {error && <Text className="text-lost font-body text-[15px]">{t('Nuk u ngarkuan postimet: {error}', { error })}</Text>}
            </View>
          }
          ItemSeparatorComponent={() => <View style={{ height: cols > 1 ? 16 : 12 }} />}
          renderItem={({ item }) => (
            <View style={cols > 1 ? { width: cardW } : { flex: 1 }}>
              <ItemCard item={item} onPress={() => router.push(`/item/${item.id}`)} />
            </View>
          )}
          ListFooterComponent={result ? <View className="mt-5"><Pager page={page} total={result.total} size={PAGE_SIZE} onChange={goTo} compact={!wide && !tablet} /></View> : undefined}
          ListEmptyComponent={
            !loading && !error ? (
              <View className="items-center p-6 gap-1.5" style={styles.empty}>
                <Text className="text-[17px] font-strong text-text">{t('Asnjë postim këtu')}</Text>
                <Text className="text-[15px] font-body text-muted text-center">{t('Provo një fjalë tjetër, një qytet tjetër, ose posto vetë sendin.')}</Text>
              </View>
            ) : undefined
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  cityPanel: { ...panel },
  safe: { flex: 1, backgroundColor: colors.bg },
  list: { padding: 20, paddingBottom: 32 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  welcome: { borderRadius: 24 },
  filterCol: { gap: 16 },
  filterRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 16 },
  searchFocus: { boxShadow: `0 0 0 3px ${tint(0.18)}` } as object,
  searchInput: { ...panel, outlineStyle: 'none' } as object,
  empty: { ...panel },
});
