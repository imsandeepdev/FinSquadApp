import { useCallback, useEffect, useState } from 'react';
import { motionEnabled } from '../motion';

/**
 * Demo data has no network, so first load and pull-to-refresh are simulated to
 * show real loading states (skeletons, refresh spinner). Resolves instantly under jest.
 * Replace the timeout with the real fetch when the API arrives.
 */
export const useMockLoad = (ms = 650) => {
  const delay = motionEnabled() ? ms : 0;
  const [loading, setLoading] = useState(delay > 0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!loading) {
      return;
    }
    const t = setTimeout(() => setLoading(false), delay);
    return () => clearTimeout(t);
  }, [loading, delay]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), delay ? 900 : 0);
  }, [delay]);

  return { loading, refreshing, onRefresh };
};
