import { Redirect, router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Home, MessageSquare, Plus, User } from 'lucide-react-native';
import { View } from 'react-native';

import { Button } from '@/components/button';
import { TopNav } from '@/components/top-nav';
import { useConversations } from '@/hooks/use-conversations';
import { useLayout } from '@/hooks/use-layout';
import { useAuth } from '@/lib/auth';
import { colors, font } from '@/theme';

export default function TabsLayout() {
  const { ready, profile } = useAuth();
  const { wide } = useLayout();
  const { unread } = useConversations();
  if (ready && !profile) return <Redirect href="/login" />;

  return (
    <Tabs
      tabBar={
        wide
          ? ({ state, descriptors, navigateToTab }) => (
              <TopNav
                links={state.routes
                  .filter((r) => r.name !== 'post')
                  .map((r) => ({
                    key: r.key,
                    label: String(descriptors[r.key]?.options.title ?? r.name),
                    badge: r.name === 'messages' ? unread : 0,
                    on: state.routes[state.index]?.key === r.key,
                    onPress: () => navigateToTab(r.key),
                  }))}
                right={
                  <>
                    {profile?.role === 'admin' && <Button small variant="secondary" label="Paneli i adminit" onPress={() => router.push('/admin')} />}
                    <Button small label="Posto një send" onPress={() => router.push('/post')} />
                  </>
                }
              />
            )
          : undefined
      }
      screenOptions={{
        tabBarPosition: wide ? 'top' : 'bottom',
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
                boxShadow: focused ? '0 0 0 3px rgba(40,112,106,0.18)' : '0 4px 10px -4px rgba(40,112,106,0.6)',
              }}>
              <Plus size={18} color={colors.onPrimary} />
            </View>
          ),
        }}
      />
      <Tabs.Screen name="messages" options={{ title: 'Mesazhet', tabBarBadge: unread || undefined, tabBarBadgeStyle: { backgroundColor: colors.primary, fontFamily: font.medium, fontSize: 11 }, tabBarIcon: ({ color }) => <MessageSquare size={22} color={color} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Profili', tabBarIcon: ({ color }) => <User size={22} color={color} /> }} />
    </Tabs>
  );
}
