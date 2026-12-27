import { Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Ticks } from '@/components/ticks';
import { tickState } from '@/lib/api';
import { cleanText } from '@/lib/clean-text';
import { listTime } from '@/lib/format';
import type { ConversationSummary } from '@/lib/types';
import { colors, font, ink } from '@/theme';
import { t } from '@/lib/i18n';

type Hover = PressableStateCallbackType & { hovered?: boolean };

/** Rows of chats: the other person, the post, the last line and an unread count. */
export function ConversationList({
  items,
  me,
  selected,
  onSelect,
}: {
  items: ConversationSummary[];
  me: string;
  selected?: number | null;
  onSelect: (id: number) => void;
}) {
  return (
    <View role="list">
      {items.map((c, i) => {
        const on = selected === c.id;
        const unread = c.unread > 0;
        const claimText =
          c.claim_status === 'pending'
            ? c.i_am_owner
              ? t('Dërgoi përgjigjet, shiko dhe vendos')
              : t('Përgjigjet presin konfirmim')
            : c.claim_status === 'rejected'
              ? c.i_am_owner
                ? t('I refuzove përgjigjet')
                : t('Përgjigjet nuk përputhen, provo sërish')
              : c.claim_status === 'accepted' && !c.last_body
                ? t('U konfirmua, caktoni takimin')
                : null;
        const preview = claimText ?? (c.last_body ? cleanText(c.last_body) : t('Ende pa mesazhe'));
        return (
          <Pressable
            key={c.id}
            role="listitem"
            aria-current={on ? 'true' : undefined}
            aria-label={`${c.other_name}, ${c.item_title}${unread ? `, ${t('{n} të palexuara', { n: c.unread })}` : ''}`}
            onPress={() => onSelect(c.id)}
            style={(s: Hover) => [styles.row, i > 0 && styles.divider, on && styles.rowOn, !on && s.hovered && styles.rowHover]}>
            <Avatar name={c.other_name} size={46} />
            <View className="flex-1 min-w-0 gap-0.5">
              <View className="flex-row items-center gap-1.5">
                <Text style={[styles.name, unread && styles.strong]} numberOfLines={1}>
                  {c.other_name}
                </Text>
                <Text style={[styles.time, unread && { color: colors.primary }]}>{listTime(c.last_at)}</Text>
              </View>
              <Text className="text-[13px] font-body text-muted" numberOfLines={1}>
                {c.i_am_owner ? t('Për postimin tënd: ') : ''}
                {c.item_title}
              </Text>
              <View className="flex-row items-center gap-1.5">
                {!claimText && c.last_sender === me && c.last_body && <Ticks state={tickState(c.last_at, c)} size={15} />}
                <Text style={[styles.preview, unread && styles.previewUnread]} numberOfLines={1}>
                  {preview}
                </Text>
                {unread && (
                  <View className="min-w-[22px] h-[22px] px-1.5 rounded-[11px] bg-primary items-center justify-center">
                    <Text className="text-[12px] font-strong text-on-primary">{c.unread}</Text>
                  </View>
                )}
              </View>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  divider: { borderTopWidth: 1, borderTopColor: ink(0.06) },
  rowHover: { backgroundColor: colors.surfaceHover },
  rowOn: { backgroundColor: colors.primaryLight },
  name: { flex: 1, fontSize: 16, fontFamily: font.medium, color: colors.text },
  strong: { color: colors.text },
  time: { fontSize: 13, fontFamily: font.regular, color: colors.muted },
  preview: { flex: 1, fontSize: 14, fontFamily: font.regular, color: colors.text },
  previewUnread: { fontFamily: font.medium },
});
