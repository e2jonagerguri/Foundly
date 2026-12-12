import { MapPin, Package } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import type { Item } from '@/lib/types';
import { timeAgo } from '@/lib/format';
import { font, colors, radius } from '@/theme';

import { KindTag, StatusTag } from './tag';

export function ItemCard({ item, onPress, showStatus }: { item: Item; onPress?: () => void; showStatus?: boolean }) {
  const lost = item.kind === 'lost';
  return (
    <Pressable
      onPress={onPress}
      style={(state: PressableStateCallbackType & { hovered?: boolean }) => [
        styles.card,
        // a linked card lifts 2px on hover and presses in on click (taste-skill hover layer)
        state.hovered && !state.pressed && styles.lifted,
        state.pressed && { transform: [{ scale: 0.99 }] },
      ]}>
      <View style={[styles.photo, { backgroundColor: lost ? colors.lostBg : colors.foundBg }]}>
        <Package size={28} color={lost ? colors.lost : colors.found} />
      </View>
      <View style={styles.info}>
        <View style={styles.tags}>
          <KindTag kind={item.kind} />
          {showStatus && <StatusTag status={item.status} />}
        </View>
        <Text style={styles.title} numberOfLines={1}>
          {item.title}
        </Text>
        <View style={styles.meta}>
          <MapPin size={14} color={colors.muted} />
          <Text style={styles.metaText} numberOfLines={1}>
            {[item.location_text, item.city].filter(Boolean).join(', ')} · {timeAgo(item.created_at)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  lifted: { transform: [{ translateY: -2 }], boxShadow: '0 10px 24px -14px rgba(43,47,54,0.35)' },
  photo: { width: 72, height: 72, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, gap: 6 },
  tags: { flexDirection: 'row', gap: 6 },
  title: { fontSize: 16, fontFamily: font.medium, color: colors.text },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { flex: 1, fontFamily: font.regular, fontSize: 13, color: colors.muted },
});
