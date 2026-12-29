import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { t } from '@/lib/i18n';
import { colors, ink } from '@/theme';

type Hover = PressableStateCallbackType & { hovered?: boolean };

/** Page numbers to show: always the first and last, the current one with its neighbours, and "…" for gaps. */
function pageList(page: number, pages: number): (number | '…')[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const out: (number | '…')[] = [1];
  const from = Math.max(2, page - 1);
  const to = Math.min(pages - 1, page + 1);
  if (from > 2) out.push('…');
  for (let p = from; p <= to; p++) out.push(p);
  if (to < pages - 1) out.push('…');
  out.push(pages);
  return out;
}

/**
 * "‹ 1 2 3 … 9 ›" under a long list, with "21–40 nga 180". Renders nothing when everything fits on one page.
 * `compact` (phones) shows only ‹ 2 / 9 ›.
 */
export function Pager({ page, total, size, onChange, compact }: { page: number; total: number; size: number; onChange: (page: number) => void; compact?: boolean }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages <= 1) return null;
  const from = (page - 1) * size + 1;
  const to = Math.min(total, page * size);
  const go = (p: number) => onChange(Math.min(pages, Math.max(1, p)));

  return (
    <View role="navigation" aria-label={t('Faqet')} className="flex-row flex-wrap items-center justify-between gap-3 py-2">
      <Text className="text-[13px] font-body text-muted">{t('{from}–{to} nga {total}', { from, to, total })}</Text>
      <View className="flex-row items-center gap-1.5">
        <PageButton label={t('Faqja e mëparshme')} disabled={page <= 1} onPress={() => go(page - 1)}>
          <ChevronLeft size={18} color={page <= 1 ? colors.muted : colors.text} />
        </PageButton>
        {compact ? (
          <Text className="min-w-[64px] text-center text-[14px] font-strong text-text">
            {page} / {pages}
          </Text>
        ) : (
          pageList(page, pages).map((p, i) =>
            p === '…' ? (
              <Text key={`gap-${i}`} className="w-6 text-center text-[14px] font-body text-muted">
                …
              </Text>
            ) : (
              <PageButton key={p} label={t('Faqja {n}', { n: p })} current={p === page} onPress={() => go(p)}>
                <Text className={p === page ? 'text-[14px] font-strong text-on-primary' : 'text-[14px] font-strong text-text'}>{p}</Text>
              </PageButton>
            ),
          )
        )}
        <PageButton label={t('Faqja tjetër')} disabled={page >= pages} onPress={() => go(page + 1)}>
          <ChevronRight size={18} color={page >= pages ? colors.muted : colors.text} />
        </PageButton>
      </View>
    </View>
  );
}

function PageButton({ label, current, disabled, onPress, children }: { label: string; current?: boolean; disabled?: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      aria-current={current ? 'page' : undefined}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={(s: Hover) => [styles.btn, current && styles.current, disabled && { opacity: 0.45 }, !current && !disabled && s.hovered && { backgroundColor: ink(0.06) }, s.pressed && !disabled && { transform: [{ scale: 0.95 }] }]}>
      {children}
    </Pressable>
  );
}

/**
 * Splits a list that is already loaded into pages. The page goes back to 1 whenever `resetKey`
 * changes (a new filter or search), and stays valid when the list gets shorter.
 */
export function usePaged<T>(list: T[] | null | undefined, size: number, resetKey: string = '') {
  const [paging, setPaging] = useState({ key: resetKey, page: 1 });
  const page = paging.key === resetKey ? paging.page : 1;
  const setPage = (p: number) => setPaging({ key: resetKey, page: p });
  const total = list?.length ?? 0;
  const pages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(page, pages);
  return { page: current, setPage, total, size, items: (list ?? []).slice((current - 1) * size, current * size) };
}

const styles = StyleSheet.create({
  btn: { minWidth: 38, height: 38, paddingHorizontal: 8, borderRadius: 19, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: ink(0.1), backgroundColor: colors.card },
  current: { backgroundColor: colors.primary, borderColor: colors.primary },
});
