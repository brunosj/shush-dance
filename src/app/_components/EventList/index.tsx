import React from 'react';

import type { Event } from '../../../payload/payload-types';
import EventListing from '../EventListing';
import { Reveal } from '../Reveal';
import { EventCursorFlyer } from './EventCursorFlyer';

interface EventListProps {
  events: Event[];
  /** Default: earliest → latest. Use 'desc' for latest → earliest. */
  sortOrder?: 'asc' | 'desc';
  tierSoldByEventId?: Record<string, Record<string, number>>;
}

function isPastEvent(date: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const eventDate = new Date(date);
  eventDate.setHours(0, 0, 0, 0);
  return eventDate.getTime() < today.getTime();
}

const EventList: React.FC<EventListProps> = ({
  events,
  sortOrder = 'asc',
  tierSoldByEventId = {},
}) => {
  const eventsSortedByDate = [...events].sort((a, b) => {
    const dateA = new Date(a.date).getTime();
    const dateB = new Date(b.date).getTime();
    return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
  });

  return (
    <EventCursorFlyer events={eventsSortedByDate}>
      <div className="container layout site-gutter my-12 lg:my-0">
        <div className="relative divide-y border-brand-gray">
          {eventsSortedByDate.map((event, index) => {
            const nextEvent = eventsSortedByDate[index + 1];
            const fadedDivider =
              isPastEvent(event.date) ||
              (nextEvent ? isPastEvent(nextEvent.date) : false);

            return (
              <Reveal
                key={event.id}
                data-event-id={event.id}
                className={`py-6 [&:first-child]:pt-0 [&:last-child]:pb-0 ${
                  fadedDivider ? 'border-black/30' : ''
                }`}
                delay={Math.min(index, 2) * 0.03}
                variant="fadeUp"
              >
                <ul className="list-none">
                  <EventListing
                    event={event}
                    imageHover={false}
                    tierSoldCounts={tierSoldByEventId[event.id]}
                  />
                </ul>
              </Reveal>
            );
          })}
        </div>
      </div>
    </EventCursorFlyer>
  );
};

export default EventList;
