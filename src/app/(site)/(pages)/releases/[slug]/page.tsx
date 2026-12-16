import type { Metadata } from 'next';
import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';

import { fetchReleaseBySlug } from '@/app/_api/fetchReleases';
import { CatalogItemScrollToTop } from '@/app/_components/shop/catalog/CatalogItemScrollToTop';
import { ShopItemPageFrame } from '@/app/_components/shop/catalog/ShopItemPageFrame';
import ReleaseListing from '@/app/_components/shop/ReleaseListing';
import type { ExtendedRelease } from '@/app/_types/extended-payload-types';
import {
  resolveMediaResource,
  resolveMediaUrl,
} from '@/app/_utilities/getMediaUrl';
import { getSiteUrl } from '@/app/_utilities/siteUrl';
import type { Media } from '@/payload/payload-types';

type PageParams = {
  params: Promise<{ slug: string }>;
};

function absoluteImageUrl(
  resource: string | Media | null | undefined,
): string | undefined {
  if (!resource) return undefined;
  const relative =
    typeof resource === 'string'
      ? resolveMediaUrl(resource)
      : resolveMediaResource(resource, 'card');
  if (!relative) return undefined;
  if (relative.startsWith('http://') || relative.startsWith('https://')) {
    return relative;
  }
  return `${getSiteUrl()}${relative.startsWith('/') ? relative : `/${relative}`}`;
}

export async function generateMetadata({
  params,
}: PageParams): Promise<Metadata> {
  const { slug } = await params;
  const { isEnabled: isDraft } = await draftMode();
  const product = await fetchReleaseBySlug(slug, { draft: isDraft });
  if (!product) return {};

  const siteUrl = getSiteUrl();
  const path = `/releases/${product.slug || product.id}`;
  const image = absoluteImageUrl(product.artwork);

  return {
    title: product.title,
    alternates: { canonical: `${siteUrl}${path}` },
    openGraph: {
      title: product.title,
      url: `${siteUrl}${path}`,
      ...(image ? { images: [{ url: image }] } : {}),
    },
  };
}

export default async function ReleaseItemPage({ params }: PageParams) {
  const { slug } = await params;
  const { isEnabled: isDraft } = await draftMode();
  const product = await fetchReleaseBySlug(slug, { draft: isDraft });

  if (!product) {
    notFound();
  }

  return (
    <main id="site-main" className="shows-page">
      <CatalogItemScrollToTop />
      <article className="container site-gutter relative">
        <ShopItemPageFrame>
          <ReleaseListing
            product={product as ExtendedRelease}
            embedded
            backHref="/releases"
          />
        </ShopItemPageFrame>
      </article>
    </main>
  );
}
