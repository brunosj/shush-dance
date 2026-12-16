'use client';

import { useLayoutEffect } from 'react';

/** Item pages must start at y=0 so the board top rule clears the fixed header. */
export function CatalogItemScrollToTop() {
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0 });
  }, []);

  return null;
}
