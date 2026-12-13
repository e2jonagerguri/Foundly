import { router } from 'expo-router';
import { MessageSquare } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { Ground } from '@/components/brand';
import { Button } from '@/components/button';
import { PageHeader, Screen } from '@/components/screen';
import { colors, font } from '@/theme';

// Chat is the next feature to build (tables already exist in the database).
export default function MessagesScreen() {
  return (
    <Screen>
      <PageHeader title="Mesazhet" />
      <Ground style={styles.empty}>
        <View style={styles.inner}>
          <View style={styles.icon}>
            <MessageSquare size={26} color={colors.primary} />
          </View>
          <Text style={styles.title}>Ende nuk ke biseda</Text>
          <Text style={styles.text}>Kur dikush të shkruan për një postim, biseda shfaqet këtu.</Text>
          <Button small variant="secondary" label="Shiko postimet" onPress={() => router.push('/home')} style={{ marginTop: 6, backgroundColor: colors.card }} />
        </View>
      </Ground>
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { borderRadius: 24 },
  inner: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 24 },
  icon: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  title: { fontSize: 19, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text },
  text: { fontSize: 15, fontFamily: font.regular, color: colors.text, textAlign: 'center', maxWidth: 300 },
});
