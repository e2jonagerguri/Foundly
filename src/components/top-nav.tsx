import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { LogoLink } from '@/components/brand';
import { router, usePathname, type Href } from 'expo-router';
import { Button } from '@/components/button';
import { useConversations } from '@/hooks/use-conversations';
import { useLayout } from '@/hooks/use-layout';
import { useAuth } from '@/lib/auth';
import { colors, font, ink } from '@/theme';
import { t, useT } from '@/lib/i18n';

type Hover = PressableStateCallbackType & { hovered?: boolean };

export type NavLink = { key: string; label: string; on: boolean; onPress: () => void; badge?: number };

/** The desktop navigation, as on the landing page: logo left, links, one action right. */
export function TopNav({ links, badge, right, home = '/home' }: { links: NavLink[]; badge?: string; right?: ReactNode; home?: Href }) {
  const { pad } = useLayout();
  return (
    <View style={[styles.bar, { paddingHorizontal: pad }]} role="navigation">
      <View style={styles.brand}>
        <LogoLink to={home} size={22} />
        {badge && <Text style={styles.badge}>{badge}</Text>}
      </View>
      <View style={styles.links}>
        {links.map((l) => (
          <Pressable
            key={l.key}
            role="link"
            aria-current={l.on ? 'page' : undefined}
            onPress={l.onPress}
            style={(s: Hover) => [styles.link, l.on && styles.linkOn, !l.on && s.hovered && styles.linkHover]}>
            <View style={styles.linkInner}>
              <Text style={[styles.linkText, l.on && styles.linkTextOn]}>{l.label}</Text>
              {!!l.badge && (
                <View style={styles.badgeDot} aria-label={t('{n} të palexuara', { n: l.badge })}>
                  <Text style={styles.badgeDotText}>{l.badge}</Text>
                </View>
              )}
            </View>
          </Pressable>
        ))}
      </View>
      <View style={styles.right}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
    backgroundColor: colors.glass,
    borderBottomWidth: 1,
    borderBottomColor: ink(0.08),
  },
  brand: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  badge: { fontSize: 12, fontFamily: font.medium, color: colors.primary, backgroundColor: colors.primaryLight, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99, overflow: 'hidden' },
  links: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  link: { minHeight: 44, paddingHorizontal: 16, borderRadius: 99, justifyContent: 'center' },
  linkInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  badgeDot: { minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  badgeDotText: { fontSize: 12, fontFamily: font.medium, color: colors.onPrimary },
  linkHover: { backgroundColor: colors.track },
  linkOn: { backgroundColor: colors.primaryLight },
  linkText: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  linkTextOn: { color: colors.primary },
  right: { flex: 1, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8 },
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
