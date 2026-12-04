import { useEffect, useRef } from 'react';

/** How often dashboards re-check the server for changes made by someone else. */
export const POLL_INTERVAL_MS = 8000;

/**
 * Re-run `callback` on an interval so one person's change shows up on
 * everyone else's screen without them pressing anything.
 *
 * Skips ticks while the tab is hidden (no point polling a screen nobody is
 * looking at) and fires once immediately on becoming visible again.
 */
export function usePolling(callback, intervalMs = POLL_INTERVAL_MS) {
  const saved = useRef(callback);
  saved.current = callback;

  useEffect(() => {
    const tick = () => {
      if (!document.hidden) saved.current();
    };
    const id = setInterval(tick, intervalMs);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [intervalMs]);
}
