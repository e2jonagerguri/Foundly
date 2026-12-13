import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Home, MessageSquare, Plus, User } from 'lucide-react-native';
import { View } from 'react-native';

import { useAuth } from '@/lib/auth';
import { colors, font } from '@/theme';

export default function TabsLayout() {
  const { ready, profile } = useAuth();
  if (ready && !profile) return <Redirect href="/login" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: 'rgba(255,255,255,0.94)',
          borderTopColor: 'rgba(43,47,54,0.08)',
          height: 74,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontSize: 12, fontFamily: font.medium },
        sceneStyle: { backgroundColor: colors.bg },
      }}>
      <Tabs.Screen name="home" options={{ title: 'Ballina', tabBarIcon: ({ color }) => <Home size={22} color={color} /> }} />
      <Tabs.Screen
        name="post"
        options={{
          title: 'Posto',
          tabBarIcon: ({ focused }) => (
            <View
              style={{
                width: 34,
                height: 30,
                borderRadius: 15,
                backgroundColor: colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: focused ? '0 0 0 3px rgba(47,127,116,0.18)' : '0 4px 10px -4px rgba(47,127,116,0.6)',
              }}>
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
