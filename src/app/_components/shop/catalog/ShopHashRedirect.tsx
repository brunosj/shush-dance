'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { shopItemHref } from './shopItemPath';
import type { ShopCatalogEntry } from './ShopListingGrid';
import { findShopListingKey, shopListingKey } from './shopListingKey';

type ShopHashRedirectProps = {
  items: ShopCatalogEntry[];
};

/** Migrate `/shop#slug` and `/releases#slug` bookmarks to item pages. */
export function ShopHashRedirect({ items }: ShopHashRedirectProps) {
  const router = useRouter();

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;

    const key = findShopListingKey(
      items.map((e) => e.product),
      hash,
    );
    if (!key) return;

    const entry = items.find((e) => shopListingKey(e.product) === key);
    if (!entry) return;

    router.replace(shopItemHref(entry.kind, entry.product));
  }, [items, router]);

  return null;
}
