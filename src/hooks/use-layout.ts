import { useWindowDimensions } from 'react-native';

/**
 * One page grid for the whole app (taste-skill: one container, equal margins).
 * Phones: 20px margins, one column. From 900px: a top navigation, 64px margins, the content spans the container.
 */
export function useLayout() {
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  return {
    wide,
    pad: wide ? 64 : 20,
    /** columns for card grids */
    cols: width >= 1200 ? 3 : wide ? 2 : 1,
  };
}
