import { router } from 'expo-router';
import { Lightbulb } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { AdminPage, EmptyState } from '@/components/admin-ui';
import { Button } from '@/components/button';
import { useQuery } from '@/hooks/use-query';
import { adminOtherSummary } from '@/lib/api';
import { OTHER_PLACES } from '@/lib/other-places';
import { timeAgo } from '@/lib/format';
import { t } from '@/lib/i18n';
import { colors, panel, tint } from '@/theme';


/** How often people pick "Tjetër" and what they type, to decide which options to add. */
export default function AdminOther() {
  const q = useQuery('admin-other', adminOtherSummary);
  const totals = q.data?.totals ?? [];
  const places = OTHER_PLACES.filter((p) => totals.some((x) => x.context === p.key));

  return (
    <AdminPage title={t('Zgjedhjet “Tjetër”')} subtitle={t('Sa herë zgjidhet “Tjetër” dhe çka shkruajnë njerëzit. Kur diçka përsëritet shpesh, ia vlen ta shtosh si opsion.')}>
      {q.error && <Text className="text-[14px] font-body text-lost">{q.error}</Text>}
      {q.data && places.length === 0 && (
        <View className="overflow-hidden" style={styles.card}>
          <EmptyState icon={<Lightbulb size={22} color={colors.primary} />} title={t('Ende asgjë')} text={t('Kur dikush zgjedh “Tjetër” diku në aplikacion, e sheh këtu.')} />
        </View>
      )}
      {places.map((p) => {
        const s = totals.find((x) => x.context === p.key)!;
        const top = (q.data?.top ?? []).filter((x) => x.context === p.key);
        const max = Math.max(1, ...top.map((x) => x.n));
        return (
          <View key={p.key} className="overflow-hidden" style={styles.card}>
            <View className="gap-1 px-5 pt-4 pb-3">
              <Text className="text-[17px] font-strong tracking-[-0.3px] text-text">{t(p.label)}</Text>
              <Text className="text-[13px] leading-[18px] font-body text-muted">{t(p.hint)}</Text>
            </View>
            <View className="flex-row flex-wrap gap-2 px-5 pb-4">
              <Stat label={t('klikime')} value={s.clicks} sub={t('{n} në 30 ditë', { n: s.clicks_30 })} />
              <Stat label={t('të dërguara')} value={s.submits} sub={t('{n} në 30 ditë', { n: s.submits_30 })} />
              <Stat label={t('persona')} value={s.people} />
            </View>
            {top.length > 0 && (
              <View className="gap-2.5 px-5 py-4 border-t border-t-ink-6">
                <Text className="text-[13px] font-strong text-muted">{t('Më të shpeshtat')}</Text>
                {top.map((x) => (
                  <View key={x.value} className="gap-1">
                    <View className="flex-row items-baseline gap-3">
                      <Text className="flex-1 text-[15px] font-body text-text" numberOfLines={2}>
                        {x.value}
                      </Text>
                      <Text className="text-[14px] font-strong text-text">×{x.n}</Text>
                      <Text className="w-[92px] text-right text-[12px] font-body text-muted">{timeAgo(x.last_at)}</Text>
                    </View>
                    <View className="h-1.5 rounded-[3px] bg-ink-6 overflow-hidden">
                      <View style={{ width: `${(x.n / max) * 100}%`, height: '100%', backgroundColor: x.n >= 3 ? colors.primary : tint(35) }} />
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        );
      })}
      {places.length > 0 && <Button variant="secondary" label={t('Rifresko')} onPress={() => q.reload()} style={{ alignSelf: 'flex-start' }} />}
      <Text className="text-[13px] leading-[18px] font-body text-muted">{t('Të dhënat e plota janë edhe në Supabase, te tabela other_choices.')}</Text>
      <Button variant="secondary" small label={t('Kthehu te paneli')} onPress={() => router.push('/admin')} style={{ alignSelf: 'flex-start' }} />
    </AdminPage>
  );
}

function Stat({ label, value, sub }: { label: string; value: number; sub?: string }) {
  return (
    <View className="min-w-[120px] gap-0.5 px-4 py-3 rounded-[14px] bg-bg">
      <Text className="text-[24px] font-strong tracking-[-0.5px] text-text">{value}</Text>
      <Text className="text-[13px] font-strong text-text">{label}</Text>
      {sub && <Text className="text-[12px] font-body text-muted">{sub}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: panel,
});
