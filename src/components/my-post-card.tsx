import { router } from 'expo-router';
import { Archive, CircleCheck, ChevronRight, Clock, EyeOff, Globe, MapPin, MessagesSquare, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { ItemThumb } from '@/components/admin-ui';
import { OwnerActions } from '@/components/owner-actions';
import { KindTag } from '@/components/tag';
import { timeAgo } from '@/lib/format';
import { t } from '@/lib/i18n';
import type { ConversationSummary, Item } from '@/lib/types';
import { colors, ink, panel } from '@/theme';

type Hover = PressableStateCallbackType & { hovered?: boolean };

/** What the post's state means for its owner, in one line with a colour. */
function statusLine(item: Item): { icon: LucideIcon; text: string; color: string; bg: string } {
  const lost = item.kind === 'lost';
  switch (item.status) {
    case 'pending':
      return { icon: Clock, text: t('Po e kontrollon një admin'), color: colors.text, bg: ink(0.06) };
    case 'approved':
      return { icon: Globe, text: t('Publik: e shohin të gjithë'), color: colors.found, bg: colors.foundBg };
    case 'returned':
      return { icon: CircleCheck, text: lost ? t('E more sendin') : t('U kthye te pronari'), color: colors.primary, bg: colors.primaryLight };
    case 'closed':
      return { icon: Archive, text: t('E mbyllur: vetëm ti e sheh'), color: colors.textSoft, bg: ink(0.05) };
    default:
      return { icon: EyeOff, text: t('Nuk u miratua: ndryshoje dhe dërgoje sërish'), color: colors.lost, bg: colors.lostBg };
  }
}

/**
 * One of my posts in "Postimet e mia": photo, name, place and time, what its state means,
 * the chats about it (and answers waiting for me), and the owner's actions, all in one card.
 */
export function MyPostCard({ item, chats, onChanged }: { item: Item; chats: ConversationSummary[]; onChanged: () => void }) {
  const s = statusLine(item);
  const StatusIcon = s.icon;
  const unread = chats.reduce((n, c) => n + c.unread, 0);
  const waiting = chats.filter((c) => c.i_am_owner && c.claim_status === 'pending').length; // answers I still have to check
  const place = item.location_text || item.city;

  return (
    <View className="overflow-hidden" style={styles.card}>
      <Pressable role="link" aria-label={t('Hap postimin {title}', { title: item.title })} onPress={() => router.push(`/item/${item.id}`)} style={(st: Hover) => [styles.top, st.hovered && { backgroundColor: ink(0.025) }]}>
        <ItemThumb kind={item.kind} photos={item.photos} category={item.category} size={76} />
        <View className="flex-1 min-w-0 gap-1.5">
          <View className="flex-row items-center gap-2">
            <KindTag kind={item.kind} />
            <Text className="text-[12.5px] font-body text-muted" numberOfLines={1}>
              {timeAgo(item.created_at)}
            </Text>
          </View>
          <Text className="text-[17px] leading-[22px] font-strong tracking-[-0.3px] text-text" numberOfLines={1}>
            {item.title}
          </Text>
          <View className="flex-row items-center gap-1">
            <MapPin size={13} color={colors.muted} />
            <Text className="flex-1 text-[13px] font-body text-muted" numberOfLines={1}>
              {place}
            </Text>
          </View>
        </View>
        <ChevronRight size={18} color={colors.muted} />
      </Pressable>

      {/* state + activity */}
      <View className="flex-row flex-wrap items-center gap-2 px-4 pb-3.5">
        <View className="flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-[99px]" style={{ backgroundColor: s.bg }}>
          <StatusIcon size={14} color={s.color} />
          <Text className="text-[13px] font-strong" style={{ color: s.color }}>
            {s.text}
          </Text>
        </View>
        {chats.length > 0 && (
          <Pressable
            role="link"
            onPress={() => router.push(chats.length === 1 ? { pathname: '/messages', params: { c: String(chats[0].id) } } : '/messages')}
            className="flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-[99px]"
            style={{ backgroundColor: waiting || unread ? colors.lostBg : ink(0.05) }}>
            <MessagesSquare size={14} color={waiting || unread ? colors.lost : colors.textSoft} />
            <Text className="text-[13px] font-strong" style={{ color: waiting || unread ? colors.lost : colors.textSoft }}>
              {waiting
                ? waiting === 1
                  ? t('1 përgjigje pret vendimin tënd')
                  : t('{n} përgjigje presin vendimin tënd', { n: waiting })
                : unread
                  ? unread === 1
                    ? t('1 mesazh i ri')
                    : t('{n} mesazhe të reja', { n: unread })
                  : chats.length === 1
                    ? t('1 bisedë')
                    : t('{n} biseda', { n: chats.length })}
            </Text>
          </Pressable>
        )}
      </View>

      <View className="px-3 py-2 border-t border-t-ink-6">
        <OwnerActions item={item} variant="compact" onChanged={onChanged} onDeleted={onChanged} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...panel, borderRadius: 20 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, paddingBottom: 12 },
});
