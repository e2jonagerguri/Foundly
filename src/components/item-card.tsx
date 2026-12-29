import { Building2, ChevronRight, CircleCheck, Clock, Hand, MapPin, ShieldCheck, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { ItemThumb } from '@/components/admin-ui';
import { useAuth } from '@/lib/auth';
import { timeAgo } from '@/lib/format';
import { useT } from '@/lib/i18n';
import type { Holder, Item } from '@/lib/types';
import { CATEGORIES, colors, ink, panel } from '@/theme';

import { KindTag, StatusTag } from './tag';

type Hover = PressableStateCallbackType & { hovered?: boolean };

const HOLDER: Record<Holder, { icon: LucideIcon; label: string }> = {
  finder: { icon: Hand, label: 'Te personi që e gjeti' },
  police: { icon: ShieldCheck, label: 'Te Policia' },
  business: { icon: Building2, label: 'Te një biznes' },
};

/**
 * A post in a list (the feed): photo or category icon, lost/found and how long ago, the name and place,
 * a line of useful facts (category, where the found item is now, or that it was returned), and who posted it.
 * Same layout as the cards in "Postimet e mia".
 */
export function ItemCard({ item, onPress, showStatus }: { item: Item; onPress?: () => void; showStatus?: boolean }) {
  const t = useT();
  const returned = item.status === 'returned';
  const category = CATEGORIES.find((c) => c.key === item.category)?.label;
  const holder = item.kind === 'found' && !returned && item.current_holder ? HOLDER[item.current_holder] : null;
  const place = [item.location_text, item.city].filter((x, i, a) => x && a.indexOf(x) === i).join(', ');
  const poster = item.owner?.full_name?.split(' ')[0];
  const mine = useAuth().profile?.id === item.owner_id;

  return (
    <Pressable
      role="link"
      aria-label={t('Hap postimin {title}', { title: item.title })}
      onPress={onPress}
      style={(s: Hover) => [
        styles.card,
        returned && { opacity: 0.85 },
        // lifts 2px on hover and presses in on click
        s.hovered && !s.pressed && styles.lifted,
        s.pressed && { transform: [{ scale: 0.99 }] },
      ]}>
      <View className="flex-row items-center gap-3.5 p-3.5 pb-3">
        <ItemThumb kind={item.kind} photos={item.photos} category={item.category} size={76} />
        <View className="flex-1 min-w-0 gap-1.5">
          <View className="flex-row items-center gap-2">
            <KindTag kind={item.kind} />
            {showStatus && <StatusTag status={item.status} />}
            <View className="flex-row items-center gap-1 shrink">
              <Clock size={12} color={colors.muted} />
              <Text className="text-[12.5px] font-body text-muted" numberOfLines={1}>
                {timeAgo(item.created_at)}
              </Text>
            </View>
          </View>
          <Text className="text-[17px] leading-[22px] font-strong tracking-[-0.3px] text-text" numberOfLines={1}>
            {item.title}
          </Text>
          <View className="flex-row items-center gap-1">
            <MapPin size={13} color={colors.muted} />
            <Text className="flex-1 min-w-0 text-[13px] font-body text-muted" numberOfLines={1}>
              {place}
            </Text>
          </View>
        </View>
        <ChevronRight size={18} color={colors.muted} />
      </View>

      {/* facts that help decide whether it's yours */}
      <View className="flex-row flex-wrap items-center gap-2 px-3.5 pb-3">
        {returned ? (
          <Fact icon={CircleCheck} label={item.kind === 'lost' ? t('U gjet') : t('U kthye te pronari')} color={colors.primary} bg={colors.primaryLight} />
        ) : (
          holder && <Fact icon={holder.icon} label={t(holder.label)} color={colors.found} bg={colors.foundBg} />
        )}
        {!!category && <Fact label={t(category)} color={colors.textSoft} bg={ink(0.05)} />}
      </View>

      <View className="flex-row items-center gap-2 px-3.5 py-2.5 border-t border-t-ink-6">
        <Text className="flex-1 text-[13px] font-body text-muted" numberOfLines={1}>
          {mine ? t('Postimi yt') : poster ? t('Postuar nga {name}', { name: poster }) : t('Postim')}
        </Text>
        <Text className="text-[13.5px] font-strong text-primary">{returned || mine ? t('Shiko') : item.kind === 'lost' ? t('E ke gjetur?') : t('A është i yti?')}</Text>
      </View>
    </Pressable>
  );
}

function Fact({ icon: Icon, label, color, bg }: { icon?: LucideIcon; label: string; color: string; bg: string }) {
  return (
    <View className="flex-row items-center gap-1.5 px-2.5 py-1 rounded-[99px]" style={{ backgroundColor: bg }}>
      {Icon && <Icon size={13} color={color} />}
      <Text className="text-[12.5px] font-strong" style={{ color }} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...panel, borderRadius: 20, overflow: 'hidden', flex: 1 },
  lifted: { transform: [{ translateY: -2 }], boxShadow: '0 1px 2px rgba(43,47,54,0.05), 0 22px 40px -22px rgba(43,47,54,0.45)' },
});
