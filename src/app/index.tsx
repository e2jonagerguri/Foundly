import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { colors } from '@/theme';

/** Entry point: sends people to login, the app, or the admin panel based on their role. */
export default function Index() {
  const { ready, profile } = useAuth();
  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (!profile) return <Redirect href="/login" />;
  if (profile.role === 'admin') return <Redirect href="/admin" />;
  return <Redirect href="/home" />;
}
