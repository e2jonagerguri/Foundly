import { router, useLocalSearchParams } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { PostForm } from '@/components/post-form';
import { UserTopNav } from '@/components/top-nav';
import { useLayout } from '@/hooks/use-layout';
import { useQuery } from '@/hooks/use-query';
import { getItem } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { colors, font } from '@/theme';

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
      <View style={styles.center}>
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
    <View style={styles.page}>
      {wide && profile && <UserTopNav />}
      {body}
    </View>
  );
}

function Notice({ title, text, back }: { title: string; text: string; back: () => void }) {
  const t = useT();
  return (
    <View style={styles.center}>
      <View style={styles.icon}>
        <Lock size={22} color={colors.muted} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.text}>{text}</Text>
      <Button variant="secondary" label={t('Kthehu')} onPress={back} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  icon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  title: { fontSize: 18, fontFamily: font.medium, color: colors.text, textAlign: 'center' },
  text: { fontSize: 14.5, lineHeight: 21, fontFamily: font.regular, color: colors.muted, textAlign: 'center', maxWidth: 380 },
});
