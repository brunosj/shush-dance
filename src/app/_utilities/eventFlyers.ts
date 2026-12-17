import type { Event, Media } from '../../payload/payload-types';

export function eventListAnchorId(eventId: Event['id']): string {
  return `event-${String(eventId)}`;
}

/** Event Flyers array plus legacy single image, deduped by media id. */
export function getEventFlyers(event: Event): Media[] {
  const rows = (
    event as Event & { images?: Array<{ image?: string | Media | null }> }
  ).images;

  const fromRows = Array.isArray(rows)
    ? rows
        .map((row) => row?.image)
        .filter((img): img is Media => Boolean(img) && typeof img !== 'string')
    : [];

  const legacy =
    event.image && typeof event.image !== 'string' ? event.image : null;

  return [...fromRows, ...(legacy ? [legacy] : [])].filter(
    (img, index, all) => all.findIndex((item) => item.id === img.id) === index,
  );
}

export function getEventCover(event: Event): Media | null {
  return getEventFlyers(event)[0] ?? null;
}

export function eventHref(event: Pick<Event, 'id' | 'slug'>): string {
  return `/events/${event.slug || event.id}`;
}
