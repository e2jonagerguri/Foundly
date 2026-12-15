import { MapPin, Package } from 'lucide-react-native';

import { PhotoThumb } from '@/components/photo-gallery';
import { Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import type { Item } from '@/lib/types';
import { timeAgo } from '@/lib/format';
import { colors, font, panel } from '@/theme';

import { KindTag, StatusTag } from './tag';
import { useT } from '@/lib/i18n';

export function ItemCard({ item, onPress, showStatus }: { item: Item; onPress?: () => void; showStatus?: boolean }) {
  useT();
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
        {item.photos[0] ? <PhotoThumb path={item.photos[0]} size={72} /> : <Package size={28} color={lost ? colors.lost : colors.found} />}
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
          <Text style={styles.metaText} numberOfLines={2}>
            {[item.location_text, item.city].filter(Boolean).join(', ')} · {timeAgo(item.created_at)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { ...panel, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12 },
  lifted: { transform: [{ translateY: -2 }], boxShadow: '0 1px 2px rgba(43,47,54,0.05), 0 22px 40px -22px rgba(43,47,54,0.45)' },
  photo: { width: 72, height: 72, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, minWidth: 0, gap: 6 },
  tags: { flexDirection: 'row', gap: 6 },
  title: { fontSize: 16, fontFamily: font.medium, letterSpacing: -0.2, color: colors.text },
  meta: { flexDirection: 'row', alignItems: 'flex-start', gap: 4 },
  metaText: { flex: 1, minWidth: 0, fontFamily: font.regular, fontSize: 13, color: colors.muted },
});
