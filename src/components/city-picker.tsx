import { Check, ChevronDown, MapPin, Search, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type PressableStateCallbackType } from 'react-native';

import { ALL_CITIES, CITIES, colors, font, ink, tint } from '@/theme';
import { t } from '@/lib/i18n';

type Hover = PressableStateCallbackType & { hovered?: boolean };

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/**
 * City: the seven big cities as quick choices, plus "Tjetër qytet" which opens a search over
 * all 38 municipalities. `allowAll` adds "Gjithë Kosova" (for filters).
 */
export function CityPicker({
  label = t('Qyteti'),
  value,
  onChange,
  allowAll = false,
}: {
  label?: string;
  value: string | null;
  onChange: (city: string | null) => void;
  allowAll?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const other = value && !(CITIES as readonly string[]).includes(value) ? value : null;
  const matches = ALL_CITIES.filter((c) => fold(c).includes(fold(q.trim())));

  const pick = (c: string | null) => {
    onChange(c);
    setOpen(false);
    setQ('');
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.label} nativeID="city-label">
        {label}
      </Text>
      <View style={styles.row} role="radiogroup" aria-labelledby="city-label">
        {allowAll && <CityChip label={t('Gjithë Kosova')} on={!value} onPress={() => pick(null)} />}
        {CITIES.map((c) => (
          <CityChip key={c} label={c} on={value === c} onPress={() => pick(c)} />
        ))}
        {other && <CityChip label={other} on onPress={() => setOpen(true)} />}
        <Pressable
          role="button"
          aria-expanded={open}
          onPress={() => setOpen((o) => !o)}
          style={(s: Hover) => [styles.more, open && styles.moreOpen, s.hovered && styles.chipHover]}>
          <Text style={styles.moreText}>{other ? t('Ndrysho') : t('Tjetër qytet')}</Text>
          <ChevronDown size={16} color={colors.primary} style={open ? { transform: [{ rotate: '180deg' }] } : undefined} />
        </Pressable>
      </View>

      {open && (
        <View style={styles.panel}>
          <View style={styles.searchBox}>
            <Search size={18} color={colors.muted} />
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder={t('Kërko komunën, p.sh. Vushtrri')}
              placeholderTextColor={colors.muted}
              autoFocus
              aria-label={t('Kërko komunën')}
              onSubmitEditing={() => matches[0] && pick(matches[0])}
              style={styles.searchInput}
            />
            {!!q && (
              <Pressable role="button" aria-label={t('Fshi kërkimin')} onPress={() => setQ('')} hitSlop={8}>
                <X size={16} color={colors.muted} />
              </Pressable>
            )}
          </View>
          <ScrollView style={{ maxHeight: 240 }} contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
            {matches.length === 0 && <Text style={styles.none}>{t('Asnjë komunë me këtë emër.')}</Text>}
            {matches.map((c) => {
              const on = value === c;
              return (
                <Pressable key={c} role="radio" aria-checked={on} onPress={() => pick(c)} style={(s: Hover) => [styles.option, on && styles.optionOn, !on && s.hovered && styles.chipHover]}>
                  <MapPin size={15} color={on ? colors.primary : colors.muted} />
                  <Text style={[styles.optionText, on && { color: colors.primary }]}>{c}</Text>
                  {on && <Check size={16} color={colors.primary} />}
                </Pressable>
              );
            })}
          </ScrollView>
          <Text style={styles.count}>{ALL_CITIES.length} komuna të Kosovës</Text>
        </View>
      )}
    </View>
  );
}

function CityChip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable role="radio" aria-checked={on} onPress={onPress} style={(s: Hover) => [styles.chip, on && styles.chipOn, !on && s.hovered && styles.chipHover, s.pressed && { transform: [{ scale: 0.97 }] }]}>
      {on && <Check size={15} color={colors.onPrimary} />}
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

const line = ink(0.12);

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  label: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1, borderColor: line, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipHover: { backgroundColor: colors.hover },
  chipText: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  chipTextOn: { color: colors.onPrimary },
  more: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderStyle: 'dashed', borderColor: tint(0.45), backgroundColor: colors.primaryLight },
  moreOpen: { borderStyle: 'solid', borderColor: colors.primary },
  moreText: { fontSize: 15, fontFamily: font.medium, color: colors.primary },
  panel: { gap: 8, padding: 10, borderRadius: 16, borderWidth: 1, borderColor: line, backgroundColor: colors.card, boxShadow: '0 12px 28px -18px rgba(43,47,54,0.35)' } as object,
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, minHeight: 44, borderRadius: 12, backgroundColor: colors.bg },
  searchInput: { flex: 1, fontSize: 15, fontFamily: font.regular, color: colors.text, paddingVertical: 10, outlineStyle: 'none' } as object,
  list: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  option: { flexBasis: '48%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 10, borderRadius: 10 },
  optionOn: { backgroundColor: colors.primaryLight },
  optionText: { flex: 1, fontSize: 15, fontFamily: font.regular, color: colors.text },
  none: { padding: 10, fontSize: 14, fontFamily: font.regular, color: colors.text },
  count: { fontSize: 12, fontFamily: font.regular, color: colors.muted, paddingHorizontal: 4 },
});
