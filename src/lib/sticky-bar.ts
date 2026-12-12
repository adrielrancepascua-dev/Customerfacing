import { useEffect } from 'react';

/** Reserves space at the bottom of the page for a fixed mobile action bar. */
export function useStickyBarSpace(active = true) {
  useEffect(() => {
    if (!active) return;
    document.body.classList.add('has-sticky-bar');
    return () => document.body.classList.remove('has-sticky-bar');
  }, [active]);
}
