import { router, useLocalSearchParams } from 'expo-router';
import { MessageSquare } from 'lucide-react-native';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ground } from '@/components/brand';
import { Button } from '@/components/button';
import { ChatThread } from '@/components/chat-thread';
import { ConversationList } from '@/components/conversation-list';
import { PageHeader } from '@/components/screen';
import { useConversations } from '@/hooks/use-conversations';
import { useLayout } from '@/hooks/use-layout';
import { colors, panel } from '@/theme';
import { t } from '@/lib/i18n';

/** Chats. Phones and tablets: the list, a chat opens on its own page. Computers: list and chat side by side. */
export default function MessagesScreen() {
  const { data, loading, error, unread, me } = useConversations();
  const { wide, pad } = useLayout();
  const params = useLocalSearchParams<{ c?: string }>();
  const items = data ?? [];
  const selected = params.c ? Number(params.c) : (items[0]?.id ?? null);

  const open = (id: number) => (wide ? router.setParams({ c: String(id) }) : router.push(`/chat/${id}`));

  const empty = (
    <Ground style={styles.empty}>
      <View className="items-center gap-2 py-12 px-6">
        <View className="w-14 h-14 rounded-[28px] bg-card items-center justify-center mb-1.5">
          <MessageSquare size={26} color={colors.primary} />
        </View>
        <Text className="text-[19px] font-strong tracking-[-0.4px] text-text">{t('Ende nuk ke biseda')}</Text>
        <Text className="text-[15px] leading-[21px] font-body text-text text-center max-w-[360px]">{t('Hap një postim dhe shtyp “Dërgo mesazh”. Kur dikush të shkruan për postimin tënd, biseda del këtu.')}</Text>
        <Button small variant="secondary" label={t('Shiko postimet')} onPress={() => router.push('/home')} style={{ marginTop: 6, backgroundColor: colors.card }} />
      </View>
    </Ground>
  );

  const subtitle = unread ? t('{n} mesazhe të palexuara', { n: unread }) : items.length ? t('Të gjitha të lexuara') : undefined;

  if (wide) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.wide, { paddingHorizontal: pad }]}>
          <PageHeader title={t('Mesazhet')} subtitle={subtitle} />
          {loading ? (
            <ActivityIndicator color={colors.primary} />
          ) : items.length === 0 ? (
            empty
          ) : (
            <View className="flex-1 flex-row gap-6 min-h-0">
              <ScrollView className="grow-0 w-[380px] overflow-hidden" style={styles.listPane}>
                <ConversationList items={items} me={me ?? ''} selected={selected} onSelect={open} />
              </ScrollView>
              <View className="flex-1 overflow-hidden" style={styles.threadPane}>{selected && <ChatThread key={selected} conversationId={selected} showBack={false} />}</View>
            </View>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.content, { paddingHorizontal: pad }]}>
        <PageHeader title={t('Mesazhet')} subtitle={subtitle} />
        {error && <Text className="text-lost font-body text-[15px]">Nuk u ngarkuan bisedat: {error}</Text>}
        {loading ? <ActivityIndicator color={colors.primary} /> : items.length === 0 ? empty : (
          <View className="overflow-hidden" style={styles.listCard}>
            <ConversationList items={items} me={me ?? ''} onSelect={open} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { paddingTop: 20, paddingBottom: 32, gap: 16 },
  wide: { flex: 1, paddingTop: 40, paddingBottom: 32, gap: 24 },
  listPane: { ...panel },
  threadPane: { ...panel },
  listCard: { ...panel },
  empty: { borderRadius: 24 },
});
