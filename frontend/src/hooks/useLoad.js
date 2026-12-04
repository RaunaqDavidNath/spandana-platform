import { useState, useEffect, useCallback } from 'react';
import { usePolling } from './usePolling';

/** Load from the API, then keep it fresh. `loader` must be a stable function. */
export function useLoad(loader) {
  const [state, setState] = useState({ data: null, error: null });

  const reload = useCallback(async () => {
    try {
      const data = await loader();
      setState({ data, error: null });
    } catch (err) {
      setState((prev) => ({ ...prev, error: err.message }));
    }
  }, [loader]);

  useEffect(() => {
    reload();
  }, [reload]);

  usePolling(reload);

  return { ...state, loading: !state.data && !state.error, reload };
}
