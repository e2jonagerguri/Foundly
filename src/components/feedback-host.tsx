import { AlertTriangle, Check, Info, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Dialog } from '@/components/dialog';
import { useLayout } from '@/hooks/use-layout';
import { setFeedbackHost, type ConfirmRequest, type Toast } from '@/lib/notify';
import { colors, font } from '@/theme';
import { t } from '@/lib/i18n';

// Dark toast: the tone shows only in the small icon, so every message reads the same calm way.
const TONE = {
  success: { icon: Check, color: '#7FD6A6', bg: 'rgba(127,214,166,0.16)' },
  error: { icon: AlertTriangle, color: '#F2A497', bg: 'rgba(242,164,151,0.16)' },
  info: { icon: Info, color: '#9FD3CB', bg: 'rgba(159,211,203,0.16)' },
} as const;
const INK = '#23272E';

const SHOW_MS = 5000;

/** Draws toasts and confirmation dialogs for notify() and confirm(). Mounted once in the root layout. */
export function FeedbackHost() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [ask, setAsk] = useState<ConfirmRequest | null>(null);
  const { wide, pad } = useLayout();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    setFeedbackHost({
      toast: (t) => setToasts((all) => [...all.slice(-2), t]),
      confirm: (c) => setAsk(c),
    });
    return () => setFeedbackHost(null);
  }, []);

  const close = (id: number) => setToasts((all) => all.filter((t) => t.id !== id));

  return (
    <>
      <View
        pointerEvents="box-none"
        style={[
          styles.stack,
          wide ? { left: pad, right: pad, bottom: 28 } : { left: 12, right: 12, bottom: 92 + insets.bottom },
        ]}
        aria-live="polite">
        {toasts.map((t) => (
          <ToastCard key={t.id} toast={t} onClose={() => close(t.id)} />
        ))}
      </View>
      {ask && (
        <Dialog
          visual={
            <View style={[styles.askIcon, { backgroundColor: ask.danger ? colors.lostBg : colors.primaryLight }]}>
              {ask.danger ? <AlertTriangle size={28} color={colors.lost} /> : <Info size={28} color={colors.primary} />}
            </View>
          }
          title={ask.title}
          primary={{
            label: ask.yesLabel,
            danger: ask.danger,
            onPress: () => {
              const run = ask.onYes;
              setAsk(null);
              run();
            },
          }}
          secondary={{ label: t('Anulo'), onPress: () => setAsk(null) }}
          onDismiss={() => setAsk(null)}>
          {ask.message}
        </Dialog>
      )}
    </>
  );
}

function ToastCard({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  const [enter] = useState(() => new Animated.Value(0));
  const [time] = useState(() => new Animated.Value(1));
  const tone = TONE[toast.tone];
  const Icon = tone.icon;
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  const ms = toast.tone === 'error' ? SHOW_MS + 3000 : toast.action ? SHOW_MS + 2000 : SHOW_MS;

  useEffect(() => {
    let alive = true;
    const native = Platform.OS !== 'web';
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!alive) return;
      if (reduce) enter.setValue(1);
      else Animated.timing(enter, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
      Animated.timing(time, { toValue: 0, duration: ms, easing: Easing.linear, useNativeDriver: native }).start();
    });
    const timer = setTimeout(() => closeRef.current(), ms);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [enter, time, ms]);

  return (
    <Animated.View
      role={toast.tone === 'error' ? 'alert' : 'status'}
      style={[
        styles.toast,
        { opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }, { scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) }] },
      ]}>
      <View style={[styles.icon, { backgroundColor: tone.bg }]}>
        <Icon size={16} color={tone.color} strokeWidth={2.4} />
      </View>
      <View style={styles.body}>
        <Text style={styles.title}>{toast.title}</Text>
        {!!toast.message && <Text style={styles.message}>{toast.message}</Text>}
      </View>
      {toast.action && (
        <Pressable
          role="button"
          onPress={() => {
            toast.action?.onPress();
            onClose();
          }}
          style={(s: { hovered?: boolean; pressed: boolean }) => [styles.action, s.hovered && { backgroundColor: 'rgba(255,255,255,0.12)' }] as object}>
          <Text style={styles.actionText}>{toast.action.label}</Text>
        </Pressable>
      )}
      <Pressable role="button" aria-label={t('Mbyll njoftimin')} onPress={onClose} hitSlop={8} style={(s: { hovered?: boolean; pressed: boolean }) => [styles.close, s.hovered && { backgroundColor: 'rgba(255,255,255,0.10)' }] as object}>
        <X size={16} color="rgba(255,255,255,0.6)" />
      </Pressable>
      <Animated.View style={[styles.timeBar, { transform: [{ scaleX: time }] }]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stack: { position: 'absolute', gap: 8, zIndex: 1000, alignItems: 'center' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    maxWidth: 480,
    paddingVertical: 10,
    paddingLeft: 12,
    paddingRight: 8,
    borderRadius: 16,
    backgroundColor: INK,
    overflow: 'hidden',
    boxShadow: '0 1px 2px rgba(20,22,26,0.20), 0 16px 36px -12px rgba(20,22,26,0.45)',
  } as object,
  icon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  body: { flexShrink: 1, gap: 1 },
  title: { fontSize: 15, lineHeight: 20, fontFamily: font.medium, color: '#FFFFFF' },
  message: { fontSize: 14, lineHeight: 19, fontFamily: font.regular, color: 'rgba(255,255,255,0.72)' },
  action: { minHeight: 36, paddingHorizontal: 12, borderRadius: 10, justifyContent: 'center', marginLeft: 4 },
  actionText: { fontSize: 14, fontFamily: font.medium, color: '#9FD3CB' },
  close: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  timeBar: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 2, backgroundColor: 'rgba(255,255,255,0.22)', transformOrigin: 'left' } as object,
  askIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
});
