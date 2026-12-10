import { StyleSheet, Text, View } from 'react-native';

import type { ItemKind, ItemStatus } from '@/lib/types';
import { colors, radius } from '@/theme';

export function KindTag({ kind }: { kind: ItemKind }) {
  const lost = kind === 'lost';
  return <Pill label={lost ? 'HUMBUR' : 'GJETUR'} bg={lost ? colors.lostBg : colors.foundBg} color={lost ? colors.lost : colors.found} caps />;
}

const STATUS: Record<ItemStatus, { label: string; bg: string; color: string }> = {
  pending: { label: 'Në pritje', bg: colors.bg, color: colors.muted },
  approved: { label: 'Aktiv', bg: colors.foundBg, color: colors.found },
  rejected: { label: 'Refuzuar', bg: colors.lostBg, color: colors.lost },
  returned: { label: 'U kthye', bg: colors.primaryLight, color: colors.primary },
};

export function StatusTag({ status }: { status: ItemStatus }) {
  const s = STATUS[status];
  return <Pill label={s.label} bg={s.bg} color={s.color} />;
}

export function Pill({ label, bg, color, caps }: { label: string; bg: string; color: string; caps?: boolean }) {
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={[styles.text, { color }, caps && styles.caps]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill },
  text: { fontSize: 12, fontWeight: '600' },
  caps: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
});
