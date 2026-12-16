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
import type { ExtendedRelease } from '@/app/_types/extended-payload-types';
import type { Page } from '@/payload/payload-types';

type PageOrLivePreview =
  | Page
  | { data?: Page | null; isLoading?: boolean }
  | null
  | undefined;

export interface ReleasesPageProps {
  data: {
    page: PageOrLivePreview;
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

const ReleasesPage: React.FC<ReleasesPageProps> = ({ data }) => {
  const page = unwrapPage(data.page);
  const { releases } = data;

  if (!page) {
    return <p>Loading...</p>;
  }

  const catalog: ShopCatalogEntry[] = (releases ?? []).map((product) => ({
    kind: 'release' as const,
    product: product as ExtendedRelease,
  }));
  const soleRelease = catalog.length === 1;

  return (
    <article
      className={[
        'container shows-page site-gutter relative',
        soleRelease ? 'catalog-page--fill' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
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
      {releases && releases.length > 0 && (
        <Reveal
          variant="fadeUp"
          className={soleRelease ? 'flex min-h-0 flex-1 flex-col' : ''}
        >
          <ShopListingGrid fillViewport={soleRelease} items={catalog} />
        </Reveal>
      )}
    </article>
  );
};

export default ReleasesPage;
