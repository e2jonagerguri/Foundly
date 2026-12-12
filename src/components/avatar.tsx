import { StyleSheet, Text, View } from 'react-native';

import { initials } from '@/lib/format';
import { font, colors } from '@/theme';

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  return (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.text, { fontFamily: font.regular, fontSize: Math.round(size * 0.36) }]}>{initials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: font.medium, letterSpacing: -0.4, color: colors.primary },
});
