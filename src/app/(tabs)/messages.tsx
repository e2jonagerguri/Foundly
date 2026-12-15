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
import { colors, font, panel } from '@/theme';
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
      <View style={styles.emptyInner}>
        <View style={styles.emptyIcon}>
          <MessageSquare size={26} color={colors.primary} />
        </View>
        <Text style={styles.emptyTitle}>{t('Ende nuk ke biseda')}</Text>
        <Text style={styles.emptyText}>{t('Hap një postim dhe shtyp “Dërgo mesazh”. Kur dikush të shkruan për postimin tënd, biseda del këtu.')}</Text>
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
            <View style={styles.split}>
              <ScrollView style={styles.listPane}>
                <ConversationList items={items} me={me ?? ''} selected={selected} onSelect={open} />
              </ScrollView>
              <View style={styles.threadPane}>{selected && <ChatThread key={selected} conversationId={selected} showBack={false} />}</View>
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
        {error && <Text style={styles.error}>Nuk u ngarkuan bisedat: {error}</Text>}
        {loading ? <ActivityIndicator color={colors.primary} /> : items.length === 0 ? empty : (
          <View style={styles.listCard}>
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
  split: { flex: 1, flexDirection: 'row', gap: 24, minHeight: 0 },
  listPane: { ...panel, flexGrow: 0, width: 380, overflow: 'hidden' },
  threadPane: { ...panel, flex: 1, overflow: 'hidden' },
  listCard: { ...panel, overflow: 'hidden' },
  empty: { borderRadius: 24 },
  emptyInner: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 24 },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  emptyTitle: { fontSize: 19, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text },
  emptyText: { fontSize: 15, lineHeight: 21, fontFamily: font.regular, color: colors.text, textAlign: 'center', maxWidth: 360 },
  error: { color: colors.lost, fontFamily: font.regular, fontSize: 15 },
});
