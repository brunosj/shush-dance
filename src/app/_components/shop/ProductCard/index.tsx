import Link from 'next/link';
import React from 'react';

import { CMSImage } from '@/app/_components/cms/CMSImage';
import { RichText } from '@/app/_components/cms/RichText';
import { shopItemHref } from '@/app/_components/shop/catalog/shopItemPath';
import Button from '@/app/_components/ui/Button';
import {
  resolveMediaResource,
  resolveMediaUrl,
} from '@/app/_utilities/getMediaUrl';
import type { ReleaseTrackItem } from '@/app/_utilities/releaseTracks';
import type { Media, Merch, Release } from '@/payload/payload-types';

import { ReleaseTracklist } from '../ReleaseTracklist';

type ReleaseCardProduct = Release & { tracks?: ReleaseTrackItem[] };

interface ProductCardProps {
  product: ReleaseCardProduct | Merch;
  type: 'release' | 'merch';
}

const ProductCard: React.FC<ProductCardProps> = ({ product, type }) => {
  const isRelease = type === 'release';

  const imageResource: string | Media | null | undefined = isRelease
    ? (product as ReleaseCardProduct).artwork
    : (product as Merch).mainImage;

  const imageUrl =
    typeof imageResource === 'string'
      ? resolveMediaUrl(imageResource)
      : resolveMediaResource(imageResource, 'card');

  const imageMedia =
    imageResource && typeof imageResource !== 'string' ? imageResource : null;

  const linkHref = shopItemHref(isRelease ? 'release' : 'merch', product);

  const release = isRelease ? (product as ReleaseCardProduct) : null;

  const artistName = release?.artist
    ? typeof release.artist === 'string'
      ? release.artist
      : release.artist.artistName
    : undefined;

  return (
    <li className="grid items-start gap-6 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-14">
      {imageUrl ? (
        <Link href={linkHref} className="relative block aspect-square w-full">
          <CMSImage
            src={imageUrl}
            alt={product.title}
            media={imageMedia}
            fill
            className="object-cover"
            sizes="(min-width: 1024px) 16rem, 11rem"
          />
        </Link>
      ) : (
        <div />
      )}

      <div className="min-w-0 space-y-4">
        <p className="catalog-meta">{isRelease ? 'Release' : 'Merch'}</p>
        <div>
          <div className="flex items-start justify-between gap-4">
            <h3 className="listing-title min-w-0">{product.title}</h3>
            <div className="shrink-0">
              <Button href={linkHref} label="Learn more" />
            </div>
          </div>
          {artistName ? <p className="listing-sub mt-1">{artistName}</p> : null}
        </div>

        {product.description ? (
          <RichText
            content={product.description}
            className="listing-copy [&_.payload-richtext>:last-child]:mb-0"
          />
        ) : null}

        {release?.tracks?.length ? (
          <ReleaseTracklist
            tracks={release.tracks}
            releaseHref={shopItemHref('release', release)}
          />
        ) : null}
      </div>
    </li>
  );
};

export default ProductCard;
