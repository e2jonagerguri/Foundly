import { useWindowDimensions } from 'react-native';

/** Widest the content gets; on bigger screens the margins grow instead (1920px monitors, 4K). */
export const MAX_CONTENT = 1200;

/**
 * One page grid for the whole app (taste-skill: one container, equal margins).
 * - phone   (< 700px): 20px margins, one column, bottom tab bar
 * - tablet  (700–1023px): 32px margins, two-column grids, bottom tab bar
 * - desktop (≥ 1024px, laptops and monitors): top navigation, margins of at least 48px,
 *   content never wider than MAX_CONTENT, three-column grids from 1200px
 */
export function useLayout() {
  const { width, height } = useWindowDimensions();
  const wide = width >= 1024;
  const tablet = !wide && width >= 700;
  const pad = wide ? Math.max(48, Math.round((width - MAX_CONTENT) / 2)) : tablet ? 32 : 20;
  const inner = width - 2 * pad;
  return {
    width,
    height,
    wide,
    tablet,
    pad,
    /** width of the content between the margins */
    inner,
    /** columns for card grids */
    cols: inner >= 1080 ? 3 : wide || tablet ? 2 : 1,
    /** laptops with short screens (1366x768, 1280x720) */
    short: height < 820,
  };
}
