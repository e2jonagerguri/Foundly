import { Text, View } from 'react-native';

import { t, useT } from '@/lib/i18n';
import type { ItemKind, ItemStatus } from '@/lib/types';
import { colors } from '@/theme';

export function KindTag({ kind }: { kind: ItemKind }) {
  const lost = kind === 'lost';
  useT();
  return <Pill label={lost ? t('Humbur') : t('Gjetur')} bg={lost ? colors.lostBg : colors.foundBg} color={lost ? colors.lost : colors.found} />;
}

const STATUS: Record<ItemStatus, { label: string; bg: string; color: string }> = {
  pending: { label: t('Në pritje'), bg: colors.bg, color: colors.muted },
  approved: { label: t('Aktiv'), bg: colors.foundBg, color: colors.found },
  rejected: { label: t('Refuzuar'), bg: colors.lostBg, color: colors.lost },
  returned: { label: t('U kthye'), bg: colors.primaryLight, color: colors.primary },
  closed: { label: t('Mbyllur'), bg: colors.bg, color: colors.muted },
};

export function StatusTag({ status }: { status: ItemStatus }) {
  useT();
  const s = STATUS[status];
  return <Pill label={t(s.label)} bg={s.bg} color={s.color} />;
}

export function Pill({ label, bg, color}: { label: string; bg: string; color: string }) {
  return (
    <View className="self-start px-2.5 py-[3px] rounded-full" style={{ backgroundColor: bg }}>
      <Text className="text-[12px] font-strong" style={{ color }}>{label}</Text>
    </View>
  );
}

