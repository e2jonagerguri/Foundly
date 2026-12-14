import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Dialog } from '@/components/dialog';
import { useLayout } from '@/hooks/use-layout';
import { setFeedbackHost, type ConfirmRequest, type Toast } from '@/lib/notify';
import { colors, font } from '@/theme';

const TONE = {
  success: { icon: CheckCircle2, color: colors.found, bg: colors.foundBg },
  error: { icon: AlertTriangle, color: colors.lost, bg: colors.lostBg },
  info: { icon: Info, color: colors.primary, bg: colors.primaryLight },
} as const;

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
          wide ? { top: 88, right: pad, width: 380 } : { left: 16, right: 16, bottom: 96 + insets.bottom },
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
          secondary={{ label: 'Anulo', onPress: () => setAsk(null) }}
          onDismiss={() => setAsk(null)}>
          {ask.message}
        </Dialog>
      )}
    </>
  );
}

function ToastCard({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  const [enter] = useState(() => new Animated.Value(0));
  const tone = TONE[toast.tone];
  const Icon = tone.icon;
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!alive) return;
      if (reduce) enter.setValue(1);
      else Animated.timing(enter, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
    });
    const timer = setTimeout(() => closeRef.current(), toast.tone === 'error' ? SHOW_MS + 3000 : SHOW_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [enter, toast.tone]);

  return (
    <Animated.View
      role={toast.tone === 'error' ? 'alert' : 'status'}
      style={[styles.toast, { opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}>
      <View style={[styles.icon, { backgroundColor: tone.bg }]}>
        <Icon size={20} color={tone.color} />
      </View>
      <View style={styles.body}>
        <Text style={styles.title}>{toast.title}</Text>
        {!!toast.message && <Text style={styles.message}>{toast.message}</Text>}
      </View>
      <Pressable role="button" aria-label="Mbyll njoftimin" onPress={onClose} hitSlop={8} style={styles.close}>
        <X size={18} color={colors.muted} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stack: { position: 'absolute', gap: 10, zIndex: 1000 },
  toast: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    paddingRight: 8,
    borderRadius: 18,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(43,47,54,0.08)',
    boxShadow: '0 2px 4px rgba(43,47,54,0.06), 0 18px 40px -16px rgba(43,47,54,0.40)',
  } as object,
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 2, paddingTop: 1 },
  title: { fontSize: 15, fontFamily: font.medium, color: colors.text },
  message: { fontSize: 14, lineHeight: 20, fontFamily: font.regular, color: colors.text },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  askIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
});
