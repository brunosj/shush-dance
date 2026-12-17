import Link from 'next/link';
import React from 'react';

import { CMSImage } from '@/app/_components/cms/CMSImage';
import { eventHref } from '@/app/_utilities/eventFlyers';
import { resolveMediaResource } from '@/app/_utilities/getMediaUrl';
import type { Event, Media } from '@/payload/payload-types';

export function EventFlyerWallTile({
  event,
  media,
}: {
  event: Event;
  media: Media;
}) {
  return (
    <Link
      href={eventHref(event)}
      className="relative block aspect-[4/5] overflow-hidden bg-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      <CMSImage
        src={resolveMediaResource(media, 'card')}
        alt={media.alt || event.title}
        media={media}
        fill
        className="object-cover"
        sizes="(min-width: 1024px) 11vw, (min-width: 768px) 14vw, 25vw"
      />
    </Link>
  );
}
