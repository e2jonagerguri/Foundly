/**
 * Tailwind for Foundly (NativeWind: the same classes work on the website and in the phone app).
 * Colours are Foundly's theme tokens. They point at CSS variables, so light/dark and the accent colour
 * switch without new classes: the website sets the variables in lib/appearance.ts, the app in the root layout.
 *   bg-card, text-muted, border-border, bg-primary, text-on-primary …   (theme.ts keys, in kebab-case)
 *   border-ink-8, bg-ink-4                                               (ink(0.08), ink(0.04): hairlines)
 *   bg-tint-20                                                           (tint(0.2): the accent, see-through)
 *   font-body, font-strong                                               (Instrument Sans 400 / 500)
 */
const scale = (prefix) => Object.fromEntries(Array.from({ length: 95 }, (_, i) => [String(i + 1), `var(--fx-${prefix}-${i + 1})`]));

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
      'lost': 'var(--fx-lost)',
      'lost-hover': 'var(--fx-lost-hover)',
      'lost-bg': 'var(--fx-lost-bg)',
      'found': 'var(--fx-found)',
      'found-bg': 'var(--fx-found-bg)',
      'bg': 'var(--fx-bg)',
      'card': 'var(--fx-card)',
      'border': 'var(--fx-border)',
      'border-hover': 'var(--fx-border-hover)',
      'text': 'var(--fx-text)',
      'text-soft': 'var(--fx-text-soft)',
      'muted': 'var(--fx-muted)',
      'hover': 'var(--fx-hover)',
      'surface-hover': 'var(--fx-surface-hover)',
      'track': 'var(--fx-track)',
      'sunken': 'var(--fx-sunken)',
      'wash': 'var(--fx-wash)',
      'bar': 'var(--fx-bar)',
      'glass': 'var(--fx-glass)',
      'glass-card': 'var(--fx-glass-card)',
      'disabled': 'var(--fx-disabled)',
      'g-teal-top': 'var(--fx-g-teal-top)',
      'g-lost-top': 'var(--fx-g-lost-top)',
      'g-found-top': 'var(--fx-g-found-top)',
      'primary': 'var(--fx-primary)',
      'primary-hover': 'var(--fx-primary-hover)',
      'primary-light': 'var(--fx-primary-light)',
      'primary-tint': 'var(--fx-primary-tint)',
      'bubble-mine': 'var(--fx-bubble-mine)',
      'on-primary': 'var(--fx-on-primary)',
        ink: scale('ink'),
        tint: scale('tint'),
      },
      fontFamily: {
        body: ['InstrumentSans_400Regular'],
        strong: ['InstrumentSans_500Medium'],
      },
    },
  },
  plugins: [],
};
