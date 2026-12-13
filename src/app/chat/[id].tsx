import { Redirect, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChatThread } from '@/components/chat-thread';
import { useLayout } from '@/hooks/use-layout';
import { useAuth } from '@/lib/auth';
import { colors } from '@/theme';

/** One chat on its own page (phones and tablets). On a computer the chat opens beside the list. */
export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ready, profile } = useAuth();
  const { wide } = useLayout();
  if (ready && !profile) return <Redirect href="/login" />;
  if (wide) return <Redirect href={`/messages?c=${id}`} />;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom']}>
      <View style={{ flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
        <ChatThread conversationId={Number(id)} />
      </View>
    </SafeAreaView>
  );
}
