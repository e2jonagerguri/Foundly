import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { LogoLink } from '@/components/brand';
import { router, usePathname, type Href } from 'expo-router';
import { Button } from '@/components/button';
import { useConversations } from '@/hooks/use-conversations';
import { useLayout } from '@/hooks/use-layout';
import { useAuth } from '@/lib/auth';
import { colors, font } from '@/theme';
import { t, useT } from '@/lib/i18n';

type Hover = PressableStateCallbackType & { hovered?: boolean };

export type NavLink = { key: string; label: string; on: boolean; onPress: () => void; badge?: number };

/** The desktop navigation, as on the landing page: logo left, links, one action right. */
export function TopNav({ links, badge, right, home = '/home' }: { links: NavLink[]; badge?: string; right?: ReactNode; home?: Href }) {
  const { pad } = useLayout();
  return (
    <View className="h-[72px] flex-row items-center gap-6 bg-glass border-b border-b-ink-8" style={{ paddingHorizontal: pad }} role="navigation">
      <View className="flex-1 flex-row items-center gap-2.5">
        <LogoLink to={home} size={22} />
        {badge && <Text className="text-[12px] font-strong text-primary bg-primary-light px-[9px] py-[3px] rounded-[99px] overflow-hidden">{badge}</Text>}
      </View>
      <View className="flex-row items-center gap-1">
        {links.map((l) => (
          <Pressable
            key={l.key}
            role="link"
            aria-current={l.on ? 'page' : undefined}
            onPress={l.onPress}
            style={(s: Hover) => [styles.link, l.on && styles.linkOn, !l.on && s.hovered && styles.linkHover]}>
            <View className="flex-row items-center gap-1.5">
              <Text style={[styles.linkText, l.on && styles.linkTextOn]}>{l.label}</Text>
              {!!l.badge && (
                <View className="min-w-5 h-5 px-1.5 rounded-[10px] bg-primary items-center justify-center" aria-label={t('{n} të palexuara', { n: l.badge })}>
                  <Text className="text-[12px] font-strong text-on-primary">{l.badge}</Text>
                </View>
              )}
            </View>
          </Pressable>
        ))}
      </View>
      <View className="flex-1 flex-row justify-end items-center gap-2">{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: 44, paddingHorizontal: 16, borderRadius: 99, justifyContent: 'center' },
  linkHover: { backgroundColor: colors.track },
  linkOn: { backgroundColor: colors.primaryLight },
  linkText: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  linkTextOn: { color: colors.primary },
});

/**
 * The signed-in user's navigation on a computer, for pages outside the tabs (a post, a chat).
 * Same links and actions as the tabs' top bar.
 */
export function UserTopNav() {
  const { profile } = useAuth();
  useT();
  const { unread } = useConversations();
  const path = usePathname();
  const links: NavLink[] = [
    { key: 'home', label: t('Ballina'), href: '/home' as const },
    { key: 'messages', label: t('Mesazhet'), href: '/messages' as const },
    { key: 'profile', label: t('Profili'), href: '/profile' as const },
  ].map((l) => ({ key: l.key, label: l.label, on: path.startsWith(l.href), badge: l.key === 'messages' ? unread : 0, onPress: () => router.push(l.href) }));
  return (
    <TopNav
      links={links}
      right={
        <>
          {profile?.role === 'admin' && <Button small variant="secondary" label={t('Paneli i adminit')} onPress={() => router.push('/admin')} />}
          <Button small label={t('Posto një send')} onPress={() => router.push('/post')} />
        </>
      }
    />
  );
}
