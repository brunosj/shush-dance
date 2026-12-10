'use client';

import {
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';

import type { Event, Media } from '../../../payload/payload-types';
import { resolveMediaResource } from '../../_utilities/getMediaUrl';
import { CMSImage } from '../CMSImage';

function eventImages(event: Event): Media[] {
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

export function EventCursorFlyer({
  events,
  children,
}: {
  events: Event[];
  children: ReactNode;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const flyerRef = useRef<HTMLDivElement>(null);
  const imagesRef = useRef<Map<string, Media>>(new Map());
  const activeIdRef = useRef<string | null>(null);
  const [image, setImage] = useState<Media | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setEnabled(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const map = new Map<string, Media>();
    for (const event of events) {
      const images = eventImages(event);
      if (images.length === 0) continue;
      const pick = images[Math.floor(Math.random() * images.length)];
      if (pick) map.set(String(event.id), pick);
    }
    imagesRef.current = map;
  }, [events]);

  function place(x: number, y: number, visible: boolean) {
    const flyer = flyerRef.current;
    if (!flyer) return;
    flyer.style.left = `${x}px`;
    flyer.style.top = `${y}px`;
    flyer.style.opacity = visible ? '0.8' : '0';
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!enabled || event.pointerType === 'touch') return;

    const rows =
      listRef.current?.querySelectorAll<HTMLElement>('[data-event-id]');
    let id: string | null = null;

    if (rows) {
      for (const row of rows) {
        const rect = row.getBoundingClientRect();
        if (event.clientY >= rect.top && event.clientY <= rect.bottom) {
          id = row.dataset.eventId ?? null;
          break;
        }
      }
    }

    const overTickets =
      event.target instanceof Element &&
      Boolean(event.target.closest('[data-hide-flyer]'));
    const nextImage = id ? imagesRef.current.get(id) : undefined;
    place(event.clientX, event.clientY, Boolean(nextImage) && !overTickets);

    if (id === activeIdRef.current) return;
    activeIdRef.current = id ?? null;
    setImage(nextImage ?? null);
  }

  function onPointerLeave() {
    activeIdRef.current = null;
    setImage(null);
    const flyer = flyerRef.current;
    if (flyer) flyer.style.opacity = '0';
  }

  return (
    <div
      ref={listRef}
      className="w-full"
      onPointerLeave={onPointerLeave}
      onPointerMove={onPointerMove}
    >
      {children}
      <div
        ref={flyerRef}
        aria-hidden
        className="pointer-events-none fixed z-20 h-32 w-28 opacity-0 transition-opacity duration-300 lg:h-64 lg:w-52"
        style={{ transform: 'translate(-50%, -50%)' }}
      >
        {image ? (
          <CMSImage
            src={resolveMediaResource(image, 'card')}
            alt=""
            media={image}
            fill
            sizes="208px"
            className="object-contain"
          />
        ) : null}
      </div>
    </div>
  );
}
