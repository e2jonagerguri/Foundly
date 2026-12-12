import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Home, MessageSquare, Plus, User } from 'lucide-react-native';
import { View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { font, colors } from '@/theme';

export default function TabsLayout() {
  const { ready, profile } = useAuth();
  if (ready && !profile) return <Redirect href="/login" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border, height: 72, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 11, fontFamily: font.medium },
        sceneStyle: { backgroundColor: colors.bg },
      }}>
      <Tabs.Screen name="home" options={{ title: 'Ballina', tabBarIcon: ({ color }) => <Home size={22} color={color} /> }} />
      <Tabs.Screen
        name="post"
        options={{
          title: 'Posto',
          tabBarIcon: () => (
            <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Plus size={18} color={colors.onPrimary} />
            </View>
          ),
        }}
      />
      <Tabs.Screen name="messages" options={{ title: 'Mesazhet', tabBarIcon: ({ color }) => <MessageSquare size={22} color={color} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Profili', tabBarIcon: ({ color }) => <User size={22} color={color} /> }} />
    </Tabs>
  );
}
