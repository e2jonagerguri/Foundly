import { friendly } from '@/lib/errors';
import { useEffect, useState } from 'react';

import { subscribe } from '@/lib/demo-store';

/** Tiny data loader: runs `load`, re-runs when `key` changes or demo data changes. */
export function useQuery<T>(key: string, load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => subscribe(() => setTick((t) => t + 1)), []);

  useEffect(() => {
    let active = true;
    load()
      .then((d) => {
        if (!active) return;
        setData(d);
        setError(null);
      })
      .catch((e: Error) => active && setError(friendly(e.message)));
    return () => {
      active = false;
    };
    // `load` is recreated every render; `key` describes its inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tick]);

  return { data, error, loading: data === null && error === null, reload: () => setTick((t) => t + 1) };
}
