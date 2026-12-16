'use client';

import Link from 'next/link';
import React, { useMemo } from 'react';

import { RichText } from '@/app/_components/cms/RichText';
import { ShopBuyStrip } from '@/app/_components/shop/catalog/ShopBuyStrip';
import type { ExtendedRelease } from '@/app/_types/extended-payload-types';

import { shopItemHref } from '@/app/_components/shop/catalog/shopItemPath';

import AddToCartButton from '../AddToCartButton';
import { ProductGallery } from '../ProductGallery';
import { buildProductGallerySlides } from '../ProductGallery/buildSlides';
import { ReleaseTracklist } from '../ReleaseTracklist';

type ReleaseListingProps = {
  product: ExtendedRelease;
  compact?: boolean;
  embedded?: boolean;
  backHref?: string;
};

export default function ReleaseListing({
  product,
  compact = false,
  embedded = false,
  backHref,
}: ReleaseListingProps) {
  const {
    title,
    description,
    images,
    price,
    artwork,
    artist,
    catalogNumber,
    releaseYear,
    tracks,
    credits,
  } = product;

  const slides = useMemo(
    () =>
      buildProductGallerySlides({
        primary: artwork,
        extraImages: images,
        title,
        primaryAlt: 'artwork',
      }),
    [artwork, images, title],
  );

  const artistName = artist
    ? typeof artist === 'string'
      ? artist
      : artist.artistName
    : undefined;

  const isCatalogItemPage = Boolean(embedded && backHref);
  const anchorId = product.slug || product.id;

  const gridGap = embedded
    ? 'gap-4 lg:grid-cols-2 lg:gap-0'
    : compact
      ? 'gap-6 lg:grid-cols-2 lg:gap-8'
      : 'gap-8 lg:grid-cols-2 lg:gap-12';

  const galleryColumnClass = embedded
    ? 'min-w-0 pt-8 pb-0 lg:self-stretch lg:border-r lg:border-brand-gray lg:py-12 lg:pr-8'
    : 'min-w-0 self-stretch';

  const copyColumnClass = embedded
    ? 'min-w-0 space-y-4 pt-0 pb-8 lg:py-12 lg:pl-8'
    : 'min-w-0 space-y-4';

  return (
    <div
      id={compact || isCatalogItemPage ? undefined : anchorId}
      className={compact || isCatalogItemPage ? '' : 'scroll-mt-24'}
    >
      <div className={`grid items-start lg:items-stretch ${gridGap}`}>
        <div className={galleryColumnClass}>
          <ProductGallery slides={slides} />
        </div>

        <div className={copyColumnClass}>
          <div className="flex items-baseline justify-between gap-4">
            {catalogNumber || releaseYear ? (
              <p className="catalog-meta text-sm tracking-[0.04em] lg:text-base">
                {[catalogNumber, releaseYear].filter(Boolean).join(' — ')}
              </p>
            ) : (
              <span />
            )}
            {backHref ? (
              <Link href={backHref} className="chrome-dismiss shrink-0">
                Back
              </Link>
            ) : null}
          </div>

          <div className="max-w-[90%]">
            <h2 className="listing-title">{title}</h2>
            {artistName ? (
              <p className="listing-sub mt-1">{artistName}</p>
            ) : null}
          </div>

          <ShopBuyStrip price={price}>
            <AddToCartButton item={product} type="release" />
          </ShopBuyStrip>

          {description ? (
            <RichText
              content={description}
              className="listing-copy [&_.payload-richtext>:last-child]:mb-0"
            />
          ) : null}

          {tracks && tracks.length > 0 ? (
            <div className="py-3">
              <ReleaseTracklist
                tracks={tracks}
                releaseHref={shopItemHref('release', product)}
              />
            </div>
          ) : null}

          {credits ? (
            <div>
              <p className="catalog-meta mb-2">Credits</p>
              <RichText
                content={credits}
                className="listing-copy [&_.payload-richtext>:last-child]:mb-0"
              />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
