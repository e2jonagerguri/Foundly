import { X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { colors } from '@/theme';
import { t } from '@/lib/i18n';

type Hover = PressableStateCallbackType & { hovered?: boolean };

const GROUPS: { key: string; label: string; emojis: string[] }[] = [
  { key: 'faces', label: '🙂', emojis: ['😀', '😊', '🙂', '😉', '😅', '😂', '😄', '😍', '🤗', '🤔', '😮', '😢', '😭', '😌', '😎', '🙃', '😬', '🥳'] },
  { key: 'hands', label: '👍', emojis: ['👍', '👎', '👋', '🙏', '👏', '🙌', '🤝', '👌', '✌️', '🤞', '💪', '👀'] },
  { key: 'hearts', label: '❤️', emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🤍', '💯', '✅', '❌', '⚠️', '❗', '❓', '🎉'] },
  { key: 'things', label: '🔑', emojis: ['🔑', '👛', '💳', '📄', '🆔', '📱', '💻', '🎒', '👜', '👓', '⌚', '💍', '☂️', '🧸', '🚲', '📚', '🐶', '🐱'] },
  { key: 'places', label: '📍', emojis: ['📍', '🗺️', '🏠', '🏢', '🚌', '🚗', '🚕', '🚉', '🏪', '☕', '🌳', '👮', '🕒', '📅'] },
];

/** A small emoji drawer above the message box, in groups. */
export function EmojiPanel({ onPick, onClose }: { onPick: (emoji: string) => void; onClose: () => void }) {
  const [group, setGroup] = useState(GROUPS[0]!.key);
  const g = GROUPS.find((x) => x.key === group)!;
  return (
    <View className="gap-1.5 p-2 rounded-[18px] border border-ink-10 bg-card mb-1" role="dialog" aria-label={t('Emoji')}>
      <View className="flex-row items-center justify-between">
        <View className="flex-row gap-0.5" role="tablist">
          {GROUPS.map((x) => (
            <Pressable
              key={x.key}
              role="tab"
              aria-selected={x.key === group}
              onPress={() => setGroup(x.key)}
              style={(s: Hover) => [styles.tab, x.key === group && styles.tabOn, s.hovered && x.key !== group && styles.hover]}>
              <Text className="text-[20px]">{x.label}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable role="button" aria-label={t('Mbyll emoji-t')} onPress={onClose} style={(s: Hover) => [styles.close, s.hovered && styles.hover]}>
          <X size={18} color={colors.muted} />
        </Pressable>
      </View>
      <ScrollView style={{ maxHeight: 168 }} contentContainerStyle={styles.grid}>
        {g.emojis.map((e) => (
          <Pressable key={e} role="button" aria-label={e} onPress={() => onPick(e)} style={(s: Hover) => [styles.cell, s.hovered && styles.hover, s.pressed && { transform: [{ scale: 0.9 }] }]}>
            <Text className="text-[26px] font-body">{e}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  tab: { width: 44, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: colors.primaryLight },
  close: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: 46, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  hover: { backgroundColor: colors.hover },
});
