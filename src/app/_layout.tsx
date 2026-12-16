import { InstrumentSans_400Regular, InstrumentSans_500Medium, useFonts } from '@expo-google-fonts/instrument-sans';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import '@/lib/appearance';
import '@/lib/web-focus';

import { FeedbackHost } from '@/components/feedback-host';
import { SessionGuard } from '@/components/session-guard';
import { AuthProvider } from '@/lib/auth';
import { colors, nativeMode } from '@/theme';

// Phones: the window behind the screens matches the theme (no white flash in dark mode).
if (Platform.OS !== 'web') SystemUI.setBackgroundColorAsync(colors.bg).catch(() => {});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ InstrumentSans_400Regular, InstrumentSans_500Medium });
  // Wait for Instrument Sans so text never jumps from the system face; on a font error, go on without it.
  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <SessionGuard>
          <StatusBar style={nativeMode === 'dark' ? 'light' : 'dark'} />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
          <FeedbackHost />
        </SessionGuard>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
