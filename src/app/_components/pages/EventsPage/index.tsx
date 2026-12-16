import React from 'react';

import { CMSImage } from '@/app/_components/cms/CMSImage';
import { EventFlyerWall } from '@/app/_components/events/EventFlyerWall';
import EventList from '@/app/_components/events/EventList';
import { resolveMediaResource } from '@/app/_utilities/getMediaUrl';
import { Event, Media, Page } from '@/payload/payload-types';

type PageOrLivePreview =
  | Page
  | { data?: Page | null; isLoading?: boolean }
  | null
  | undefined;

export interface EventsPageProps {
  data: {
    page: PageOrLivePreview;
    events?: Event[];
    tierSoldByEventId?: Record<string, Record<string, number>>;
  };
}

function unwrapPage(page: PageOrLivePreview): Page | null {
  if (page == null) return null;
  if ('data' in page && !('title' in page)) {
    return page.data ?? null;
  }
  return page as Page;
}

function heroHeightVh(value: number | null | undefined): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : 50;
  return Math.min(100, Math.max(10, Math.round(n)));
}

function EventsHero({ media, height }: { media: Media; height: number }) {
  const src = resolveMediaResource(media);
  if (!src) return null;

  const focalX = media.focalX ?? 50;
  const focalY = media.focalY ?? 50;

  return (
    <div
      className="relative w-full overflow-hidden"
      style={{ height: `${height}vh` }}
    >
      <CMSImage
        src={src}
        alt={media.alt || ''}
        media={media}
        fill
        priority
        sizes="100vw"
        className="object-cover"
        style={{ objectPosition: `${focalX}% ${focalY}%` }}
      />
    </div>
  );
}

const EventsPage: React.FC<EventsPageProps> = ({ data }) => {
  const page = unwrapPage(data.page);
  const { events, tierSoldByEventId } = data;

  if (!page) {
    return <p>Loading...</p>;
  }

  const heroMedia =
    page.heroImage && typeof page.heroImage !== 'string'
      ? page.heroImage
      : null;

  const hasHero = Boolean(heroMedia);

  return (
    <article className="relative w-full">
      {heroMedia ? (
        <EventsHero media={heroMedia} height={heroHeightVh(page.heroHeight)} />
      ) : null}
      <div className={hasHero ? 'w-full' : 'shows-page w-full'}>
        <EventFlyerWall events={events ?? []} />
        <EventList
          events={events ?? []}
          sortOrder="desc"
          tierSoldByEventId={tierSoldByEventId}
          intro={page.content}
          hasHero={hasHero}
          skipHeaderPadding={!hasHero}
        />
      </div>
    </article>
  );
};

export default EventsPage;
