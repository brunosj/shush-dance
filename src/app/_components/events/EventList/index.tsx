import React from 'react';

import { RichText } from '@/app/_components/cms/RichText';
import { hasRichText } from '@/app/_components/cms/RichText/hasRichText';
import EventListing from '@/app/_components/events/EventListing';
import { Reveal } from '@/app/_components/ui/Reveal';
import { eventListAnchorId } from '@/app/_utilities/eventFlyers';
import type { Event } from '@/payload/payload-types';

interface EventListProps {
  events: Event[];
  /** Default: earliest → latest. Use 'desc' for latest → earliest. */
  sortOrder?: 'asc' | 'desc';
  tierSoldByEventId?: Record<string, Record<string, number>>;
  intro?: unknown;
  /** When a page hero sits above the list, skip the large header clear. */
  hasHero?: boolean;
  /** Parent already applied `.shows-page` (flyer wall, etc.). */
  skipHeaderPadding?: boolean;
}

const EventList: React.FC<EventListProps> = ({
  events,
  sortOrder = 'asc',
  tierSoldByEventId = {},
  intro,
  hasHero = false,
  skipHeaderPadding = false,
}) => {
  const eventsSortedByDate = [...events].sort((a, b) => {
    const dateA = new Date(a.date).getTime();
    const dateB = new Date(b.date).getTime();
    return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
  });

  const showIntro = hasRichText(intro);

  if (eventsSortedByDate.length === 0 && !showIntro) {
    return null;
  }

  return (
    <div
      className={
        hasHero
          ? 'container site-gutter mt-10 lg:mt-16'
          : skipHeaderPadding
            ? 'container site-gutter'
            : 'container shows-page site-gutter'
      }
    >
      {showIntro ? (
        <Reveal
          variant="fadeUp"
          className="mb-8 max-w-3xl [&_.payload-richtext>:last-child]:mb-0"
        >
          <RichText
            content={intro}
            className="richText richTextManifesto font-display"
          />
        </Reveal>
      ) : null}
      {eventsSortedByDate.length > 0 ? (
        <div className="board-list board-list--events">
          {Array.from(
            { length: Math.ceil(eventsSortedByDate.length / 3) },
            (_, row) => {
              const trio = eventsSortedByDate.slice(row * 3, row * 3 + 3);
              return (
                <div key={trio[0].id} className="board-row board-row--three">
                  {trio.map((event, col) => (
                    <Reveal
                      key={event.id}
                      id={eventListAnchorId(event.id)}
                      className="event-board-cell board-item scroll-mt-24 flex h-full w-full min-w-0 flex-col py-0 lg:scroll-mt-32"
                      delay={Math.min(row * 3 + col, 4) * 0.05}
                      variant="fadeUp"
                    >
                      <EventListing
                        event={event}
                        compact
                        tierSoldCounts={tierSoldByEventId[event.id]}
                      />
                    </Reveal>
                  ))}
                </div>
              );
            },
          )}
        </div>
      ) : null}
    </div>
  );
};

export default EventList;
