import React from 'react';

import type { ReleaseWithTracks } from '@/app/_api/fetchReleases';
import { RichText } from '@/app/_components/cms/RichText';
import { hasRichText } from '@/app/_components/cms/RichText/hasRichText';
import { ShopHashRedirect } from '@/app/_components/shop/catalog/ShopHashRedirect';
import {
  type ShopCatalogEntry,
  ShopListingGrid,
} from '@/app/_components/shop/catalog/ShopListingGrid';
import { Reveal } from '@/app/_components/ui/Reveal';
import type {
  ExtendedMerch,
  ExtendedRelease,
} from '@/app/_types/extended-payload-types';
import type { Merch, Page } from '@/payload/payload-types';

type PageOrLivePreview =
  | Page
  | { data?: Page | null; isLoading?: boolean }
  | null
  | undefined;

export interface ShopPageProps {
  data: {
    page: PageOrLivePreview;
    merchItems?: Merch[];
    releases?: ReleaseWithTracks[];
  };
}

function unwrapPage(page: PageOrLivePreview): Page | null {
  if (page == null) return null;
  if ('data' in page && !('title' in page)) {
    return page.data ?? null;
  }
  return page as Page;
}

const ShopPage: React.FC<ShopPageProps> = ({ data }) => {
  const page = unwrapPage(data.page);
  const { merchItems, releases } = data;

  if (!page) {
    return <p>Loading...</p>;
  }

  const catalog: ShopCatalogEntry[] = [
    ...(releases ?? []).map(
      (product): ShopCatalogEntry => ({
        kind: 'release',
        product: product as ExtendedRelease,
      }),
    ),
    ...(merchItems ?? []).map(
      (product): ShopCatalogEntry => ({
        kind: 'merch',
        product: product as ExtendedMerch,
      }),
    ),
  ];

  return (
    <article className="container shows-page site-gutter relative">
      <ShopHashRedirect items={catalog} />
      {hasRichText(page.content) ? (
        <Reveal
          variant="fadeUp"
          className="mb-10 max-w-3xl [&_.payload-richtext>:last-child]:mb-0"
        >
          <RichText
            content={page.content}
            className="richText richTextManifesto font-display"
          />
        </Reveal>
      ) : null}
      {catalog.length > 0 ? (
        <Reveal variant="fadeUp">
          <ShopListingGrid items={catalog} />
        </Reveal>
      ) : null}
    </article>
  );
};

export default ShopPage;
