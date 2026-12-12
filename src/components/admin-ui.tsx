import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { font, colors, radius } from '@/theme';

export function AdminPage({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View>
        <Text style={styles.title}>{title}</Text>
        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      {children}
    </ScrollView>
  );
}

/** Card with a header. `grow` is only for panels placed side by side in a row. */
export function Panel({ title, right, children, grow }: { title: string; right?: ReactNode; children: ReactNode; grow?: number }) {
  return (
    <View style={[styles.panel, grow ? { flexGrow: grow, flexBasis: 360 } : null]}>
      <View style={styles.panelHead}>
        <Text style={styles.panelTitle}>{title}</Text>
        {right}
      </View>
      {children}
    </View>
  );
}

export function Row({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

export function EmptyRow({ text }: { text: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.subtitle}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 28, gap: 20 },
  title: { fontSize: 26, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text },
  subtitle: { fontFamily: font.regular, fontSize: 14, color: colors.muted },
  panel: { borderRadius: radius.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  panelHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16 },
  panelTitle: { fontSize: 17, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12, paddingHorizontal: 20, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.border },
});
