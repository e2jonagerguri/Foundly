import { Package, Search, Trash2, X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type PressableStateCallbackType } from 'react-native';

import { CATEGORY_ICONS } from '@/components/category-picker';
import { PhotoThumb } from '@/components/photo-gallery';
import { useLayout } from '@/hooks/use-layout';
import type { ItemKind } from '@/lib/types';

import { colors, font, ink, panel, type } from '@/theme';
import { t } from '@/lib/i18n';

type Hover = PressableStateCallbackType & { hovered?: boolean };

/** Admin page: large title, optional line and control, then content (after the landing page's app frame). */
export function AdminPage({ title, subtitle, right, children }: { title: string; subtitle?: string; right?: ReactNode; children: ReactNode }) {
  const { wide, pad } = useLayout();
  return (
    <ScrollView contentContainerStyle={[styles.page, { paddingHorizontal: pad }, !wide && { paddingTop: 16, gap: 16 }]}>
      <View className="flex-row flex-wrap items-end gap-3">
        <View style={{ flex: 1, gap: 4, minWidth: 220 }}>
          <Text style={type.title} accessibilityRole="header">
            {title}
          </Text>
          {subtitle && <Text className="text-[15px] font-body text-text">{subtitle}</Text>}
        </View>
        {right}
      </View>
      {children}
    </ScrollView>
  );
}

/** White panel with a header. `grow` is only for panels placed side by side in a row. */
export function Panel({ title, right, children, grow }: { title: string; right?: ReactNode; children: ReactNode; grow?: number }) {
  return (
    <View className="overflow-hidden" style={[styles.panel, grow ? { flexGrow: grow, flexShrink: 1, flexBasis: 320, minWidth: 0 } : null]}>
      <View className="flex-row items-center justify-between px-5 py-4">
        <Text className="text-[17px] font-strong tracking-[-0.3px] text-text">{title}</Text>
        {right}
      </View>
      {children}
    </View>
  );
}

/** Column labels above table rows (sentence case, muted). */
export function Cols({ labels }: { labels: { text: string; width?: number; flex?: number }[] }) {
  return (
    <View className="flex-row gap-3 px-5 py-2.5 bg-surface-hover border-t border-t-ink-6">
      {labels.map((l) => (
        <Text key={l.text} className="text-[13px] font-strong text-muted" style={l.width ? { width: l.width } : { flex: l.flex ?? 1 }}>
          {l.text}
        </Text>
      ))}
    </View>
  );
}

export function Row({ children, onPress }: { children: ReactNode; onPress?: () => void }) {
  if (!onPress) return <View className="flex-row items-center flex-wrap gap-3 px-5 py-[13px] border-t border-t-ink-6">{children}</View>;
  return (
    <Pressable onPress={onPress} style={(s: Hover) => [styles.row, s.hovered && styles.rowHover]}>
      {children}
    </Pressable>
  );
}

export function EmptyRow({ text }: { text: string }) {
  return (
    <View className="flex-row items-center flex-wrap gap-3 px-5 py-[13px] border-t border-t-ink-6">
      <Text className="text-[14px] font-body text-muted">{text}</Text>
    </View>
  );
}

/** Empty panel body: an icon, one line of what it means, and a quieter second line. */
export function EmptyState({ icon, title, text, action, inline }: { icon: ReactNode; title: string; text?: string; action?: ReactNode; inline?: boolean }) {
  if (inline) {
    // quiet one-line version for small dashboard panels
    return (
      <View className="flex-row items-center gap-3 px-5 py-4 border-t border-t-ink-6">
        <View className="w-8 h-8 rounded-[16px] bg-bg items-center justify-center">{icon}</View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text className="text-[14px] font-strong text-text">{title}</Text>
          {!!text && <Text className="text-[13px] leading-[18px] font-body text-muted">{text}</Text>}
        </View>
      </View>
    );
  }
  return (
    <View className="items-center gap-1.5 px-6 pt-7 pb-8 border-t border-t-ink-6">
      <View className="w-12 h-12 rounded-[24px] bg-primary-light items-center justify-center mb-1.5">{icon}</View>
      <Text className="text-[15px] font-strong text-text text-center">{title}</Text>
      {!!text && <Text className="text-[14px] leading-[20px] font-body text-muted text-center max-w-[360px]">{text}</Text>}
      {action}
    </View>
  );
}

/** A post's first photo, or its category icon on the lost/found tint. Shows "+2" for more photos. */
export function ItemThumb({ kind, photos, category, size = 56 }: { kind: ItemKind; photos?: string[]; category?: string; size?: number }) {
  const lost = kind === 'lost';
  const Icon = (category && CATEGORY_ICONS[category]) || Package;
  return (
    <View className="rounded-[12px] overflow-hidden items-center justify-center" style={{ width: size, height: size, backgroundColor: lost ? colors.lostBg : colors.foundBg }}>
      {photos?.[0] ? <PhotoThumb path={photos[0]} size={size} /> : <Icon size={Math.round(size * 0.38)} color={lost ? colors.lost : colors.found} />}
      {!!photos && photos.length > 1 && (
        <View className="absolute right-1 bottom-1 px-1.5 rounded-[99px] bg-ink-75">
          <Text className="text-[11px] font-strong text-[#FFFFFF]">+{photos.length - 1}</Text>
        </View>
      )}
    </View>
  );
}

/** Segmented tabs with counts, e.g. "Në pritje 2". */
export function Tabs<T extends string>({ value, onChange, tabs, label }: { value: T; onChange: (v: T) => void; tabs: { key: T; label: string; count?: number }[]; label: string }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} role="tablist" aria-label={label}>
      {tabs.map((t) => {
        const on = t.key === value;
        return (
          <Pressable
            key={t.key}
            role="tab"
            aria-selected={on}
            onPress={() => onChange(t.key)}
            style={(s: Hover) => [styles.tab, on && styles.tabOn, !on && s.hovered && styles.tabHover]}>
            <Text style={[styles.tabText, on && styles.tabTextOn]}>{t.label}</Text>
            {t.count !== undefined && (
              <View style={[styles.count, on && styles.countOn]}>
                <Text style={[styles.countText, on && styles.countTextOn]}>{t.count}</Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Search box with a clear button. */
export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <View className="flex-row items-center gap-2.5 min-h-12 px-4 rounded-[99px] bg-card border border-ink-12">
      <Search size={18} color={colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        aria-label={placeholder}
        style={[styles.searchInput, { outlineStyle: 'none' } as object]}
      />
      {!!value && (
        <Pressable onPress={() => onChange('')} aria-label={t('Pastro kërkimin')} hitSlop={10} className="w-7 h-7 rounded-[14px] items-center justify-center">
          <X size={16} color={colors.muted} />
        </Pressable>
      )}
    </View>
  );
}

/** Round red-outline trash button (44px target) with a a label for screen readers. */
export function TrashButton({ onPress, label = t('Fshi postimin përgjithmonë') }: { onPress: () => void; label?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      aria-label={label}
      onPress={onPress}
      style={(s: Hover) => [styles.trash, s.hovered && styles.trashHover, s.pressed && { transform: [{ scale: 0.95 }] }]}>
      <Trash2 size={17} color={colors.lost} />
    </Pressable>
  );
}

/** Number tile for the dashboard. */
export function StatTile({ icon, tint, value, label }: { icon: ReactNode; tint: string; value?: number; label: string }) {
  return (
    <View className="grow basis-[200px] flex-row items-center gap-3.5 p-[18px]" style={styles.stat}>
      <View className="w-11 h-11 rounded-[12px] items-center justify-center" style={{ backgroundColor: tint }}>{icon}</View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text className="text-[28px] leading-[32px] font-strong tracking-[-0.8px] text-text">{value ?? '–'}</Text>
        <Text className="text-[14px] font-body text-muted">{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingTop: 40, paddingBottom: 64, gap: 24 },
  panel: { ...panel },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12, paddingHorizontal: 20, paddingVertical: 13, borderTopWidth: 1, borderTopColor: ink(0.06) },
  rowHover: { backgroundColor: colors.surfaceHover },
  stat: { ...panel },
  tabs: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 99, backgroundColor: colors.track },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingHorizontal: 16, borderRadius: 99 },
  tabOn: { backgroundColor: colors.card, boxShadow: '0 1px 2px rgba(43,47,54,0.10), 0 4px 12px rgba(43,47,54,0.06)' } as object,
  tabHover: { backgroundColor: colors.wash },
  tabText: { fontSize: 14, fontFamily: font.medium, color: colors.muted },
  tabTextOn: { color: colors.text },
  count: { minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: 11, backgroundColor: ink(0.08), alignItems: 'center', justifyContent: 'center' },
  countOn: { backgroundColor: colors.primaryLight },
  countText: { fontSize: 12, fontFamily: font.medium, color: colors.muted },
  countTextOn: { color: colors.primary },
  searchInput: { flex: 1, minWidth: 0, fontSize: 15, fontFamily: font.regular, color: colors.text, paddingVertical: 12 },
  trash: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: ink(0.12), alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  trashHover: { backgroundColor: colors.lostBg, borderColor: colors.lostBg },
});
