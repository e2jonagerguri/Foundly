import { Check, CheckCheck } from 'lucide-react-native';

import type { TickState } from '@/lib/api';
import { colors } from '@/theme';
import { t } from '@/lib/i18n';

export const TICK_COLORS = { sent: '#7B8390', delivered: '#7B8390', read: colors.primary } as const;

const LABEL = { sent: t('Dërguar'), delivered: t('Dorëzuar'), read: t('Lexuar') } as const;

/** WhatsApp-style: ✓ sent, ✓✓ grey delivered, ✓✓ in the chosen accent colour once read. */
export function Ticks({ state, size = 16 }: { state: TickState; size?: number }) {
  const Icon = state === 'sent' ? Check : CheckCheck;
  return <Icon size={size} strokeWidth={2.4} color={TICK_COLORS[state]} aria-label={LABEL[state]} />;
}

export const tickLabel = (state: TickState) => LABEL[state];
