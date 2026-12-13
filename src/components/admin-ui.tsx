import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { useLayout } from '@/hooks/use-layout';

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
  statValue: { fontSize: 28, lineHeight: 32, fontFamily: font.medium, letterSpacing: -0.8, color: colors.text },
});
