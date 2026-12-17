import type { Metadata } from 'next';
import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';

import { fetchEventBySlug } from '@/app/_api/fetchEvents';
import { getLocalPayload } from '@/app/_api/localPayload';
import EventListing from '@/app/_components/events/EventListing';
import { CatalogItemScrollToTop } from '@/app/_components/shop/catalog/CatalogItemScrollToTop';
import { ShopItemPageFrame } from '@/app/_components/shop/catalog/ShopItemPageFrame';
import { eventHref, getEventCover } from '@/app/_utilities/eventFlyers';
import {
  resolveMediaResource,
  resolveMediaUrl,
} from '@/app/_utilities/getMediaUrl';
import { getSiteUrl } from '@/app/_utilities/siteUrl';
import type { Media } from '@/payload/payload-types';
import { getTierSoldCountsForEventIds } from '@/payload/utils/ticketTierCapacity';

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
  const event = await fetchEventBySlug(slug, { draft: isDraft });
  if (!event) return {};

  const siteUrl = getSiteUrl();
  const path = eventHref(event);
  const image = absoluteImageUrl(getEventCover(event) ?? undefined);

  return {
    title: event.title,
    alternates: { canonical: `${siteUrl}${path}` },
    openGraph: {
      title: event.title,
      url: `${siteUrl}${path}`,
      ...(image ? { images: [{ url: image }] } : {}),
    },
  };
}

export default async function EventItemPage({ params }: PageParams) {
  const { slug } = await params;
  const { isEnabled: isDraft } = await draftMode();
  const event = await fetchEventBySlug(slug, { draft: isDraft });

  if (!event) {
    notFound();
  }

  const payload = await getLocalPayload();
  const tierSoldByEventId = await getTierSoldCountsForEventIds(payload, [
    event.id,
  ]);
  const tierSoldCounts = tierSoldByEventId[event.id] ?? {};

  return (
    <main id="site-main" className="shows-page">
      <CatalogItemScrollToTop />
      <article className="container site-gutter relative">
        <ShopItemPageFrame>
          <EventListing
            event={event}
            embedded
            backHref="/events"
            tierSoldCounts={tierSoldCounts}
          />
        </ShopItemPageFrame>
      </article>
    </main>
  );
}