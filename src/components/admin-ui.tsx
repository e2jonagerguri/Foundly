import { Package, Search, Trash2, X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type PressableStateCallbackType } from 'react-native';

import { CATEGORY_ICONS } from '@/components/category-picker';
import { PhotoThumb } from '@/components/photo-gallery';
import { useLayout } from '@/hooks/use-layout';
import type { ItemKind } from '@/lib/types';

import { colors, font, panel, type } from '@/theme';

type Hover = PressableStateCallbackType & { hovered?: boolean };

/** Admin page: large title, optional line and control, then content (after the landing page's app frame). */
export function AdminPage({ title, subtitle, right, children }: { title: string; subtitle?: string; right?: ReactNode; children: ReactNode }) {
  const { wide, pad } = useLayout();
  return (
    <ScrollView contentContainerStyle={[styles.page, { paddingHorizontal: pad }, !wide && { paddingTop: 16, gap: 16 }]}>
      <View style={styles.head}>
        <View style={{ flex: 1, gap: 4, minWidth: 220 }}>
          <Text style={type.title} accessibilityRole="header">
            {title}
          </Text>
          {subtitle && <Text style={styles.lead}>{subtitle}</Text>}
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
    <View style={[styles.panel, grow ? { flexGrow: grow, flexShrink: 1, flexBasis: 320, minWidth: 0 } : null]}>
      <View style={styles.panelHead}>
        <Text style={styles.panelTitle}>{title}</Text>
        {right}
      </View>
      {children}
    </View>
  );
}

/** Column labels above table rows (sentence case, muted). */
export function Cols({ labels }: { labels: { text: string; width?: number; flex?: number }[] }) {
  return (
    <View style={styles.cols}>
      {labels.map((l) => (
        <Text key={l.text} style={[styles.colText, l.width ? { width: l.width } : { flex: l.flex ?? 1 }]}>
          {l.text}
        </Text>
      ))}
    </View>
  );
}

export function Row({ children, onPress }: { children: ReactNode; onPress?: () => void }) {
  if (!onPress) return <View style={styles.row}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={(s: Hover) => [styles.row, s.hovered && styles.rowHover]}>
      {children}
    </Pressable>
  );
}

export function EmptyRow({ text }: { text: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.subtitle}>{text}</Text>
    </View>
  );
}

/** Empty panel body: an icon, one line of what it means, and a quieter second line. */
export function EmptyState({ icon, title, text, action, inline }: { icon: ReactNode; title: string; text?: string; action?: ReactNode; inline?: boolean }) {
  if (inline) {
    // quiet one-line version for small dashboard panels
    return (
      <View style={styles.emptyInline}>
        <View style={styles.emptyInlineIcon}>{icon}</View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.emptyInlineTitle}>{title}</Text>
          {!!text && <Text style={styles.emptyInlineText}>{text}</Text>}
        </View>
      </View>
    );
  }
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>{icon}</View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {!!text && <Text style={styles.emptyText}>{text}</Text>}
      {action}
    </View>
  );
}

/** A post's first photo, or its category icon on the lost/found tint. Shows "+2" for more photos. */
export function ItemThumb({ kind, photos, category, size = 56 }: { kind: ItemKind; photos?: string[]; category?: string; size?: number }) {
  const lost = kind === 'lost';
  const Icon = (category && CATEGORY_ICONS[category]) || Package;
  return (
    <View style={[styles.thumb, { width: size, height: size, backgroundColor: lost ? colors.lostBg : colors.foundBg }]}>
      {photos?.[0] ? <PhotoThumb path={photos[0]} size={size} /> : <Icon size={Math.round(size * 0.38)} color={lost ? colors.lost : colors.found} />}
      {!!photos && photos.length > 1 && (
        <View style={styles.more}>
          <Text style={styles.moreText}>+{photos.length - 1}</Text>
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
    <View style={styles.search}>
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
        <Pressable onPress={() => onChange('')} aria-label="Pastro kërkimin" hitSlop={10} style={styles.clear}>
          <X size={16} color={colors.muted} />
        </Pressable>
      )}
    </View>
  );
}

/** Round red-outline trash button (44px target) with a a label for screen readers. */
export function TrashButton({ onPress, label = 'Fshi postimin përgjithmonë' }: { onPress: () => void; label?: string }) {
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
    <View style={styles.stat}>
      <View style={[styles.statIcon, { backgroundColor: tint }]}>{icon}</View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.statValue}>{value ?? '–'}</Text>
        <Text style={styles.subtitle}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingTop: 40, paddingBottom: 64, gap: 24 },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 12 },
  lead: { fontSize: 15, fontFamily: font.regular, color: colors.text },
  subtitle: { fontSize: 14, fontFamily: font.regular, color: colors.muted },
  panel: { ...panel, overflow: 'hidden' },
  panelHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16 },
  panelTitle: { fontSize: 17, fontFamily: font.medium, letterSpacing: -0.3, color: colors.text },
  cols: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingVertical: 10, backgroundColor: '#FAFAF8', borderTopWidth: 1, borderTopColor: 'rgba(43,47,54,0.06)' },
  colText: { fontSize: 13, fontFamily: font.medium, color: colors.muted },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12, paddingHorizontal: 20, paddingVertical: 13, borderTopWidth: 1, borderTopColor: 'rgba(43,47,54,0.06)' },
  rowHover: { backgroundColor: '#FAFAF8' },
  stat: { ...panel, flexGrow: 1, flexBasis: 200, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 },
  statIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', gap: 6, paddingHorizontal: 24, paddingTop: 28, paddingBottom: 32, borderTopWidth: 1, borderTopColor: 'rgba(43,47,54,0.06)' },
  emptyInline: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 16, borderTopWidth: 1, borderTopColor: 'rgba(43,47,54,0.06)' },
  emptyInlineIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  emptyInlineTitle: { fontSize: 14, fontFamily: font.medium, color: colors.text },
  emptyInlineText: { fontSize: 13, lineHeight: 18, fontFamily: font.regular, color: colors.muted },
  emptyIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  emptyTitle: { fontSize: 15, fontFamily: font.medium, color: colors.text, textAlign: 'center' },
  emptyText: { fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: colors.muted, textAlign: 'center', maxWidth: 360 },
  thumb: { borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  more: { position: 'absolute', right: 4, bottom: 4, paddingHorizontal: 6, borderRadius: 99, backgroundColor: 'rgba(43,47,54,0.75)' },
  moreText: { fontSize: 11, fontFamily: font.medium, color: '#FFFFFF' },
  tabs: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 99, backgroundColor: '#ECECE8' },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingHorizontal: 16, borderRadius: 99 },
  tabOn: { backgroundColor: colors.card, boxShadow: '0 1px 2px rgba(43,47,54,0.10), 0 4px 12px rgba(43,47,54,0.06)' } as object,
  tabHover: { backgroundColor: 'rgba(255,255,255,0.55)' },
  tabText: { fontSize: 14, fontFamily: font.medium, color: colors.muted },
  tabTextOn: { color: colors.text },
  count: { minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: 11, backgroundColor: 'rgba(43,47,54,0.08)', alignItems: 'center', justifyContent: 'center' },
  countOn: { backgroundColor: colors.primaryLight },
  countText: { fontSize: 12, fontFamily: font.medium, color: colors.muted },
  countTextOn: { color: colors.primary },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 16, borderRadius: 99, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(43,47,54,0.12)' },
  searchInput: { flex: 1, minWidth: 0, fontSize: 15, fontFamily: font.regular, color: colors.text, paddingVertical: 12 },
  clear: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  trash: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(43,47,54,0.12)', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  trashHover: { backgroundColor: colors.lostBg, borderColor: colors.lostBg },
  statValue: { fontSize: 28, lineHeight: 32, fontFamily: font.medium, letterSpacing: -0.8, color: colors.text },
});
