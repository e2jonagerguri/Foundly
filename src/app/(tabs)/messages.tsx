import { MessageSquare } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { font, colors } from '@/theme';

// Chat is the next feature to build (tables already exist in the database).
export default function MessagesScreen() {
  return (
    <Screen>
      <Text style={styles.title}>Mesazhet</Text>
      <View style={styles.empty}>
        <MessageSquare size={36} color={colors.muted} />
        <Text style={styles.emptyTitle}>Ende nuk ke biseda</Text>
        <Text style={styles.muted}>Kur dikush të shkruan për një postim, biseda do të shfaqet këtu.</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontFamily: font.medium, letterSpacing: -0.4, color: colors.text },
  empty: { alignItems: 'center', gap: 8, paddingTop: 80, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 17, fontFamily: font.medium, color: colors.text },
  muted: { fontFamily: font.regular, fontSize: 14, color: colors.muted, textAlign: 'center' },
});
