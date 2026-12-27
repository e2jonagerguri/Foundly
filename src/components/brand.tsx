import { router, type Href } from 'expo-router';
import { Platform, Pressable, StyleSheet, View, type PressableStateCallbackType, type ViewStyle } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { colors, font } from '@/theme';
import { t } from '@/lib/i18n';

/** Foundly's mark: a map pin with a check in it ("found, right here") on a tile in the accent colour. */
export function Mark({ size = 22, color }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <MarkShape color={color} />
    </Svg>
  );
}

function MarkShape({ color }: { color?: string }) {
  const tile = color ?? colors.primary;
  return (
    <>
      <Rect x="0" y="0" width="24" height="24" rx="7" fill={tile} />
      <Path d="M12 4.2c-3.3 0-5.9 2.5-5.9 5.8 0 4 4.6 8.4 5.3 9.1.3.3.8.3 1.1 0 .7-.7 5.4-5.1 5.4-9.1 0-3.3-2.6-5.8-5.9-5.8z" fill={colors.onPrimary} />
      <Path d="M9.6 10.1l1.6 1.6 3.2-3.3" fill="none" stroke={tile} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

/** Mark + name, as in the landing page's nav, drawn as one picture so the name never drifts off the page's left line. */
export function Logo({ size = 22, color = colors.text }: { size?: number; color?: string }) {
  const name = t('GjejSendin'); // GjejSendin in Albanian, Foundly in English
  const h = Math.round(size * 1.3);
  const w = Math.round(size * (name === 'Foundly' ? 5.1 : 1.45 + 0.57 * name.length));
  const m = size * 1.05;
  return (
    <View role="img" aria-label={name} style={{ width: w, height: h }}>
      <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <G transform={`translate(0 ${(h - m) / 2}) scale(${m / 24})`}>
          <MarkShape />
        </G>
        <SvgText x={m + size * 0.4} y={h / 2 + size * 0.36} fontSize={size} fontFamily={font.medium} letterSpacing={-0.5} fill={color}>
          {name}
        </SvgText>
      </Svg>
    </View>
  );
}

/**
 * The logo as a link to the main page. `to="site"` opens the public landing page (from sign-in and sign-up);
 * otherwise it goes to the given app page, e.g. /home or /admin.
 */
export function LogoLink({ to, size = 22 }: { to: Href | 'site'; size?: number }) {
  const go = () => {
    if (to === 'site') {
      if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.assign('/');
      return;
    }
    router.push(to);
  };
  return (
    <Pressable
      role="link"
      aria-label={to === 'site' ? t('GjejSendin, faqja kryesore') : t('GjejSendin, kthehu në fillim')}
      onPress={go}
      style={(s: PressableStateCallbackType & { hovered?: boolean }) => [styles.logoLink, s.hovered && { opacity: 0.75 }, s.pressed && { transform: [{ scale: 0.97 }] }]}>
      <Logo size={size} />
    </Pressable>
  );
}

/**
 * The landing hero's ground, as a still: soft teal light low-left, warm sand light top-right.
 * (The landing page animates it with a WebGL grain; the app keeps it still and light.)
 */
export function Ground({ style, children, tone = 'teal' }: { style?: ViewStyle; children?: React.ReactNode; tone?: 'teal' | 'lost' | 'found' }) {
  const t = TONES[tone];
  if (Platform.OS === 'web') {
    // On the web the ground is a CSS background, a layer behind the content rather than a picture.
    const backgroundImage = `radial-gradient(75% 62% at 18% 112%, ${t.low}, transparent), radial-gradient(70% 58% at 86% -6%, ${t.high}, transparent), linear-gradient(${t.top}, ${t.bottom})`;
    return <View style={[styles.ground, { backgroundImage } as ViewStyle, style]}>{children}</View>;
  }
  return (
    <View className="overflow-hidden" style={style}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id={`base-${tone}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={t.top} />
            <Stop offset="1" stopColor={t.bottom} />
          </LinearGradient>
          <RadialGradient id={`low-${tone}`} cx="18" cy="112" rx="75" ry="62" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={t.low} stopOpacity="1" />
            <Stop offset="1" stopColor={t.low} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={`high-${tone}`} cx="86" cy="-6" rx="70" ry="58" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={t.high} stopOpacity="1" />
            <Stop offset="1" stopColor={t.high} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill={`url(#base-${tone})`} />
        <Rect x="0" y="0" width="100" height="100" fill={`url(#low-${tone})`} />
        <Rect x="0" y="0" width="100" height="100" fill={`url(#high-${tone})`} />
      </Svg>
      {children}
    </View>
  );
}

const TONES = {
  teal: { top: colors.gTealTop, bottom: colors.gTealBottom, low: colors.gTealLow, high: colors.gTealHigh },
  lost: { top: colors.gLostTop, bottom: colors.gLostBottom, low: colors.gLostLow, high: colors.gLostHigh },
  found: { top: colors.gFoundTop, bottom: colors.gFoundBottom, low: colors.gFoundLow, high: colors.gFoundHigh },
};

const styles = StyleSheet.create({
  logoLink: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoText: { fontFamily: font.medium, letterSpacing: -0.5 },
  ground: { overflow: 'hidden' },
});
