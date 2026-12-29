import { isValidElement, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Modal, Platform, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { useLayout } from '@/hooks/use-layout';
import { colors, ink } from '@/theme';

/**
 * A small centred dialog: a picture on top (avatar, countdown…), a title, one line or two of text,
 * and a main action with a quieter second one. Escape / Android back = `onDismiss`.
 */
export function Dialog({
  visual,
  title,
  children,
  primary,
  secondary,
  onDismiss,
}: {
  visual: ReactNode;
  title: string;
  children: ReactNode;
  primary: { label: string; onPress: () => void; danger?: boolean; disabled?: boolean; loading?: boolean };
  secondary: { label: string; onPress: () => void };
  onDismiss: () => void;
}) {
  const { wide, tablet } = useLayout();
  const stacked = !wide && !tablet;
  const [enter] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (reduce) enter.setValue(1);
      else Animated.timing(enter, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
    });
    return () => {
      cancelled = true;
    };
  }, [enter]);

  return (
    <Modal transparent visible animationType="none" onRequestClose={onDismiss}>
      <Animated.View style={[styles.backdrop, { opacity: enter }]}>
        <Animated.View
          role="alertdialog"
          aria-labelledby="dialog-title"
          aria-modal
          style={[
            styles.card,
            { opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }, { scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1] }) }] },
          ]}>
          <View className="mb-2">{visual}</View>
          <Text nativeID="dialog-title" className="text-[22px] leading-[28px] font-strong tracking-[-0.5px] text-text text-center">
            {title}
          </Text>
          {!isValidElement(children) ? <Text className="text-[15px] leading-[22px] font-body text-text text-center max-w-[340px]">{children}</Text> : <View className="self-stretch gap-3">{children}</View>}
          <View style={[styles.actions, stacked && styles.actionsStacked]}>
            {stacked ? (
              <>
                <Button label={primary.label} variant={primary.danger ? 'danger' : 'primary'} onPress={primary.onPress} disabled={primary.disabled} loading={primary.loading} />
                <Button label={secondary.label} variant="secondary" onPress={secondary.onPress} />
              </>
            ) : (
              <>
                <Button label={secondary.label} variant="secondary" onPress={secondary.onPress} style={{ flex: 1 }} />
                <Button label={primary.label} variant={primary.danger ? 'danger' : 'primary'} onPress={primary.onPress} disabled={primary.disabled} loading={primary.loading} style={{ flex: 1 }} />
              </>
            )}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: ink(0.42),
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(6px)' } as object) : null),
  } as object,
  card: {
    width: '100%',
    maxWidth: 460,
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingTop: 32,
    paddingBottom: 24,
    gap: 10,
    borderRadius: 28,
    backgroundColor: colors.card,
    boxShadow: '0 2px 4px rgba(43,47,54,0.06), 0 30px 60px -20px rgba(43,47,54,0.45)',
  } as object,
  actions: { flexDirection: 'row', gap: 10, alignSelf: 'stretch', marginTop: 14 },
  actionsStacked: { flexDirection: 'column' },
});
