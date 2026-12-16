'use client';

import Link from 'next/link';
import React from 'react';

import { CMSImage } from '@/app/_components/cms/CMSImage';
import type {
  ExtendedMerch,
  ExtendedRelease,
} from '@/app/_types/extended-payload-types';
import {
  resolveMediaResource,
  resolveMediaUrl,
} from '@/app/_utilities/getMediaUrl';

import { shopItemHref } from './shopItemPath';

type ShopListingTeaserProps = {
  kind: 'merch' | 'release';
  product: ExtendedMerch | ExtendedRelease;
};

export function ShopListingTeaser({ kind, product }: ShopListingTeaserProps) {
  const isRelease = kind === 'release';
  const { title, price } = product;
  const href = shopItemHref(kind, product);

  const imageResource = isRelease
    ? (product as ExtendedRelease).artwork
    : (product as ExtendedMerch).mainImage;

  const imageUrl =
    typeof imageResource === 'string'
      ? resolveMediaUrl(imageResource)
      : resolveMediaResource(imageResource, 'card');

  const imageMedia =
    imageResource && typeof imageResource !== 'string' ? imageResource : null;

  const categoryLabel = isRelease
    ? 'Release'
    : (product as ExtendedMerch).itemType
      ? String((product as ExtendedMerch).itemType)
      : 'Merch';

  const secondaryLine = isRelease
    ? (() => {
        const { artist } = product as ExtendedRelease;
        if (!artist) return null;
        return typeof artist === 'string' ? artist : artist.artistName;
      })()
    : null;

  const priceLine = price && price > 0 ? `€${price.toFixed(2)}` : null;

  return (
    <Link
      href={href}
      scroll
      className="shop-teaser-hit grid h-full min-h-full w-full flex-1 grid-cols-[8.25rem_minmax(0,1fr)] items-start gap-5 px-[var(--site-gutter)] py-10 text-left sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-7 md:px-8 md:py-12"
      aria-label={`View ${title}`}
    >
      {imageUrl ? (
        <div className="relative aspect-square w-full bg-black/5">
          <CMSImage
            src={imageUrl}
            alt=""
            media={imageMedia}
            fill
            sizes="11rem"
            className="object-cover"
          />
        </div>
      ) : (
        <div />
      )}

      <div className="flex h-[8.25rem] min-w-0 flex-col gap-2 sm:h-[11rem] sm:gap-2.5">
        <p className="catalog-meta text-sm capitalize tracking-[0.04em]">
          {categoryLabel}
        </p>

        <div className="min-w-0">
          <h3 className="listing-title-board text-balance">{title}</h3>
          {secondaryLine ? (
            <p className="listing-sub mt-1 text-[0.8125rem] leading-snug">
              {secondaryLine}
            </p>
          ) : null}
        </div>

        {priceLine ? (
          <p className="mt-auto text-[0.8125rem] font-medium leading-none tabular-nums text-black md:text-sm">
            {priceLine}
          </p>
        ) : null}
      </div>
    </Link>
  );
}
