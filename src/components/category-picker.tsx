import {
  Baby,
  Bike,
  BookOpen,
  CreditCard,
  FileText,
  Gem,
  Glasses,
  KeyRound,
  Laptop,
  Package,
  PawPrint,
  Shirt,
  ShoppingBag,
  Smartphone,
  Umbrella,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';

import { useLayout } from '@/hooks/use-layout';
import { CATEGORIES, colors, font, ink } from '@/theme';
import { trackOther } from '@/lib/api';
import { t } from '@/lib/i18n';

type Hover = PressableStateCallbackType & { hovered?: boolean };

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  dokumente: FileText,
  portofol: Wallet,
  kartela: CreditCard,
  celesa: KeyRound,
  telefon: Smartphone,
  kompjuter: Laptop,
  canta: ShoppingBag,
  veshje: Shirt,
  bizhuteri: Gem,
  syze: Glasses,
  kafshe: PawPrint,
  femije: Baby,
  biciklete: Bike,
  libra: BookOpen,
  cader: Umbrella,
  tjeter: Package,
};

/** Kinds of items as a grid of tiles with an icon; 3 across on phones, 4 on wider screens. */
export function CategoryPicker({ value, onChange }: { value: string; onChange: (key: string) => void }) {
  const { width } = useLayout();
  const across = width < 420 ? 3 : 4;
  return (
    <View className="gap-2.5">
      <Text className="text-[14px] font-strong text-text" nativeID="cat-label">
        {t('Kategoria')}
      </Text>
      <View className="flex-row flex-wrap gap-2 justify-between" role="radiogroup" aria-labelledby="cat-label">
        {CATEGORIES.map((c) => {
          const Icon = CATEGORY_ICONS[c.key] ?? Package;
          const on = value === c.key;
          return (
            <Pressable
              key={c.key}
              role="radio"
              aria-checked={on}
              onPress={() => {
                if (c.key === 'tjeter' && !on) trackOther('category', 'click');
                onChange(c.key);
              }}
              style={(s: Hover) => [
                styles.tile,
                { flexBasis: across === 3 ? '31.5%' : '23.5%' },
                on && styles.tileOn,
                !on && s.hovered && styles.tileHover,
                s.pressed && { transform: [{ scale: 0.97 }] },
              ]}>
              <View style={[styles.icon, on && styles.iconOn]}>
                <Icon size={20} color={on ? colors.onPrimary : colors.primary} />
              </View>
              <Text style={[styles.text, on && styles.textOn]} numberOfLines={2}>
                {t(c.label)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexGrow: 0,
    minHeight: 84,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: ink(0.12),
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  tileOn: { borderColor: colors.primary, backgroundColor: colors.primaryLight, boxShadow: `0 0 0 1px ${colors.primary}` } as object,
  tileHover: { backgroundColor: colors.surfaceHover, borderColor: ink(0.2) },
  icon: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  iconOn: { backgroundColor: colors.primary },
  text: { fontSize: 13, lineHeight: 16, fontFamily: font.medium, color: colors.text, textAlign: 'center' },
  textOn: { color: colors.primary },
});
