import React from 'react';

import { Reveal } from '@/app/_components/ui/Reveal';
import { eventListAnchorId, getEventCover } from '@/app/_utilities/eventFlyers';
import type { Event } from '@/payload/payload-types';

import { EventFlyerWallTile } from './EventFlyerWallTile';

export interface EventFlyerWallProps {
  events: Event[];
}

export function EventFlyerWall({ events }: EventFlyerWallProps) {
  const sorted = [...events].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  if (sorted.length === 0) {
    return null;
  }

  return (
    <Reveal variant="fadeIn" className="w-full">
      <nav
        aria-label="Event flyers"
        className="grid w-full grid-cols-4 gap-0 bg-black sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-9"
      >
        {sorted.map((event) => {
          const media = getEventCover(event);
          if (media) {
            return (
              <EventFlyerWallTile key={event.id} event={event} media={media} />
            );
          }

          return (
            <a
              key={event.id}
              href={`#${eventListAnchorId(event.id)}`}
              aria-label={event.title}
              className="relative block aspect-[4/5] bg-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            />
          );
        })}
      </nav>
    </Reveal>
  );
}
