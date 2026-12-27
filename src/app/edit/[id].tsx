import { router, useLocalSearchParams } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { ActivityIndicator, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { PostForm } from '@/components/post-form';
import { UserTopNav } from '@/components/top-nav';
import { useLayout } from '@/hooks/use-layout';
import { useQuery } from '@/hooks/use-query';
import { getItem } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { colors } from '@/theme';

/** /edit/:id — the owner changes their post. */
export default function EditPostScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const itemId = Number(id);
  const { profile } = useAuth();
  const { wide } = useLayout();
  const { data: item, loading } = useQuery(`item|${itemId}`, () => getItem(itemId));

  let body;
  if (loading || !profile) {
    body = (
      <View className="flex-1 items-center justify-center gap-3 p-6">
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  } else if (!item || item.owner_id !== profile.id) {
    body = <Notice title={t('Nuk mund ta ndryshosh këtë postim')} text={t('Vetëm kush e ka postuar mund ta ndryshojë.')} back={() => router.replace('/profile')} />;
  } else if (item.status === 'returned' || item.status === 'closed') {
    body = <Notice title={t('Rihape postimin para se ta ndryshosh')} text={t('Postimi është i mbyllur. Rihape te faqja e postimit, pastaj ndryshoje.')} back={() => router.replace(`/item/${item.id}`)} />;
  } else {
    body = <PostForm key={item.id} editing={item} />;
  }

  return (
    <View className="flex-1 bg-bg">
      {wide && profile && <UserTopNav />}
      {body}
    </View>
  );
}

function Notice({ title, text, back }: { title: string; text: string; back: () => void }) {
  const t = useT();
  return (
    <View className="flex-1 items-center justify-center gap-3 p-6">
      <View className="w-[52px] h-[52px] rounded-[16px] items-center justify-center bg-card">
        <Lock size={22} color={colors.muted} />
      </View>
      <Text className="text-[18px] font-strong text-text text-center">{title}</Text>
      <Text className="text-[14.5px] leading-[21px] font-body text-muted text-center max-w-[380px]">{text}</Text>
      <Button variant="secondary" label={t('Kthehu')} onPress={back} />
    </View>
  );
}

