import { InstrumentSans_400Regular, InstrumentSans_500Medium, useFonts } from '@expo-google-fonts/instrument-sans';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import '@/lib/appearance';
import '@/lib/web-focus';

import { FeedbackHost } from '@/components/feedback-host';
import { SessionGuard } from '@/components/session-guard';
import { AuthProvider } from '@/lib/auth';
import { colors } from '@/theme';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ InstrumentSans_400Regular, InstrumentSans_500Medium });
  // Wait for Instrument Sans so text never jumps from the system face; on a font error, go on without it.
  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <SessionGuard>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
          <FeedbackHost />
        </SessionGuard>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
