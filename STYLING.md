# Styling Foundly

Foundly uses **Tailwind** through **NativeWind**: the same `className` works on the website and in the phone app.

```tsx
<View className="flex-row items-center gap-3 rounded-[16px] border border-ink-8 bg-card p-4">
  <Text className="text-[15px] font-strong text-text">Portofol i zi</Text>
  <Text className="text-[13px] font-body text-muted">Prishtinë · dje</Text>
</View>
```

## Colours (follow light/dark and the chosen accent automatically)
- Theme tokens from `src/theme.ts`, in kebab-case: `bg-bg`, `bg-card`, `text-text`, `text-text-soft`, `text-muted`,
  `bg-primary`, `text-on-primary`, `bg-primary-light`, `text-lost`, `bg-lost-bg`, `text-found`, `bg-found-bg`, …
- Hairlines and soft fills: `border-ink-8`, `bg-ink-4` (= `ink(0.08)`, `ink(0.04)`), 1–95.
- The accent, see-through: `bg-tint-20` (= `tint(0.2)`).

## Type
- `font-body` (Instrument Sans 400) and `font-strong` (500). Never bolder.
- Sizes and line heights in px: `text-[15px] leading-[21px]`.

## Conditional classes
```tsx
import { cn } from '@/lib/cn';
<View className={cn('rounded-[12px] p-3', selected && 'bg-primary-light')} />
```

## What still uses `style`
- Hover/pressed callbacks on `Pressable` (`style={(s) => …}`), shadows, transforms and web-only effects.
- Values computed at runtime (`{ height }`, a colour from a prop).
- Our own components (`Button`, `Field`, `Ground`, …) take `style`, not `className`.

`className` and `style` can sit on the same element; `style` wins where both set the same thing.
