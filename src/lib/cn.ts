/** Joins Tailwind classes, skipping the ones whose condition is false: cn('p-4', on && 'bg-card'). */
export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}
