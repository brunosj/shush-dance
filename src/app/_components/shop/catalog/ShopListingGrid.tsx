'use client';

import React, { useMemo } from 'react';

import { Reveal } from '@/app/_components/ui/Reveal';
import type {
  ExtendedMerch,
  ExtendedRelease,
} from '@/app/_types/extended-payload-types';

import { buildShopPairs } from './buildShopSegments';
import { shopListingKey } from './shopListingKey';
import { ShopListingTeaser } from './ShopListingTeaser';

export type ShopCatalogEntry =
  | { kind: 'merch'; product: ExtendedMerch }
  | { kind: 'release'; product: ExtendedRelease };

type ShopListingGridProps = {
  items: ShopCatalogEntry[];
  /** Stretch the lone board row to fill remaining viewport (e.g. one release). */
  fillViewport?: boolean;
};

function entryKey(entry: ShopCatalogEntry): string {
  return shopListingKey(entry.product);
}

export function ShopListingGrid({
  items,
  fillViewport = false,
}: ShopListingGridProps) {
  const pairs = useMemo(() => buildShopPairs(items), [items]);
  const stretchRow = fillViewport && pairs.length === 1;

  return (
    <div
      className={[
        'board-list board-list--shop',
        stretchRow ? 'board-list--fill' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {pairs.map((pair) => {
        const rowKey = pair.items.map((e) => entryKey(e)).join('-');
        const rowFull = pair.items.length === 1;

        return (
          <div
            key={rowKey}
            className={[
              'board-row',
              rowFull ? 'board-row--full' : '',
              stretchRow ? 'board-row--fill' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {pair.items.map((entry, col) => (
              <Reveal
                key={entryKey(entry)}
                className={[
                  'board-item shop-teaser-cell flex h-full w-full min-w-0 flex-col',
                  stretchRow
                    ? 'shop-teaser-cell--fill min-h-[12.5rem] md:min-h-0'
                    : 'min-h-[12.5rem] md:min-h-[14rem]',
                ]
                  .filter(Boolean)
                  .join(' ')}
                delay={Math.min(pair.pairIndex * 2 + col, 4) * 0.05}
                variant="fadeUp"
              >
                <ShopListingTeaser kind={entry.kind} product={entry.product} />
              </Reveal>
            ))}
          </div>
        );
      })}
    </div>
  );
}
