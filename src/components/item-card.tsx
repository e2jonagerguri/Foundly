import { MapPin, Package } from 'lucide-react-native';

import { PhotoThumb } from '@/components/photo-gallery';
import { Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import type { Item } from '@/lib/types';
import { timeAgo } from '@/lib/format';
import { colors, panel } from '@/theme';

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
      <View className="w-[72px] h-[72px] rounded-[12px] overflow-hidden items-center justify-center" style={{ backgroundColor: lost ? colors.lostBg : colors.foundBg }}>
        {item.photos[0] ? <PhotoThumb path={item.photos[0]} size={72} /> : <Package size={28} color={lost ? colors.lost : colors.found} />}
      </View>
      <View className="flex-1 min-w-0 gap-1.5">
        <View className="flex-row gap-1.5">
          <KindTag kind={item.kind} />
          {showStatus && <StatusTag status={item.status} />}
        </View>
        <Text className="text-[16px] font-strong tracking-[-0.2px] text-text" numberOfLines={1}>
          {item.title}
        </Text>
        <View className="flex-row items-start gap-1">
          <MapPin size={14} color={colors.muted} />
          <Text className="flex-1 min-w-0 font-body text-[13px] text-muted" numberOfLines={2}>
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
});
