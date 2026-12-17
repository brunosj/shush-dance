'use client';

import Link from 'next/link';
import React, { useMemo } from 'react';
import toast from 'react-hot-toast';
import { useShoppingCart } from 'use-shopping-cart';

import { CMSImage } from '@/app/_components/cms/CMSImage';
import { RichText } from '@/app/_components/cms/RichText';
import { ProductGallery } from '@/app/_components/shop/ProductGallery';
import { buildProductGallerySlides } from '@/app/_components/shop/ProductGallery/buildSlides';
import Button from '@/app/_components/ui/Button';
import { formatCatalogMetaDate } from '@/app/_utilities/eventDateMeta';
import { eventHref, getEventCover, getEventFlyers } from '@/app/_utilities/eventFlyers';
import { resolveMediaResource } from '@/app/_utilities/getMediaUrl';
import type { Artist, Event } from '@/payload/payload-types';
import { isTierSoldOutForDisplay } from '@/payload/utils/ticketTierCapacity';
import { normalizeBuyerQuestionDefs } from '@/utilities/buyerQuestions';
import {
  canAddCurrencyToCart,
  formatMoneyAmount,
  normalizeCurrency,
} from '@/utilities/currency';
import { buildTicketCartId, DEFAULT_TICKET_VAT_RATE } from '@/utilities/tax';

interface EventListingProps {
  event: Event;
  imageHover?: boolean;
  /** Half-width cells on the events page. */
  compact?: boolean;
  /** Detail page: release-style two-column layout inside shop frame. */
  embedded?: boolean;
  backHref?: string;
  /** Paid units sold per tier id (for maxQuantity caps). */
  tierSoldCounts?: Record<string, number>;
}

function eventArtistLine(event: Event): string | null {
  if (!event.artists?.length) return null;
  const names = event.artists
    .map((artist: Artist | string) =>
      typeof artist === 'string' ? artist : artist.artistName,
    )
    .filter(Boolean);
  return names.length > 0 ? names.join(', ') : null;
}

const EventListing: React.FC<EventListingProps> = ({
  event,
  compact = false,
  embedded = false,
  backHref,
  tierSoldCounts = {},
}) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const { addItem, cartDetails } = useShoppingCart();
  const eventCurrency = normalizeCurrency(
    (event as Event & { currency?: string | null }).currency,
  );

  const eventDate = new Date(event.date);
  const isPastEvent = eventDate.setHours(0, 0, 0, 0) < today.getTime();

  const cover = getEventCover(event);
  const artistsLine = eventArtistLine(event);
  const detailHref = eventHref(event);

  const slides = useMemo(() => {
    if (!embedded) return [];
    const flyers = getEventFlyers(event);
    const primary = flyers[0];
    const extraImages = flyers.slice(1).map((image) => ({ image }));
    return buildProductGallerySlides({
      primary,
      extraImages,
      title: event.title,
      primaryAlt: 'flyer',
    });
  }, [embedded, event]);

  const handleAddToCart = (tier) => {
    const allowed = canAddCurrencyToCart(cartDetails, eventCurrency);
    if (allowed.ok === false) {
      toast.error(
        `Your cart is in ${allowed.cartCurrency}. Empty it (or remove other-currency items) before adding ${eventCurrency} tickets.`,
      );
      return;
    }

    const vatRate =
      typeof tier.vatRate === 'number' ? tier.vatRate : DEFAULT_TICKET_VAT_RATE;
    const priceMajor =
      typeof tier.price === 'number'
        ? tier.price
        : parseFloat(String(tier.price));
    const priceCents = Math.round(priceMajor * 100);

    const item = {
      id: buildTicketCartId(String(event.id), String(tier.id)),
      name: tier.tierName,
      parentItem: event.title,
      price: priceCents,
      currency: eventCurrency,
      quantity: 1,
      description: `Ticket for ${event.title}`,
      priceObject: {
        value: priceCents,
        currency: eventCurrency,
      },
      product_data: {
        metadata: {
          isDigital: 'true',
          type: 'ticket',
          itemType: 'ticket',
          eventId: event.id,
          tierId: tier.id,
          tierName: tier.tierName,
          vatRate,
          currency: eventCurrency,
          eventTitle: event.title,
          eventDate: event.date,
          eventLocation: event.location,
          stripePriceId: tier.stripePriceId || null,
          buyerQuestionsJson: (() => {
            const normalized = normalizeBuyerQuestionDefs(
              (tier as { buyerQuestions?: unknown }).buyerQuestions,
            );
            return normalized.length > 0 ? JSON.stringify(normalized) : '';
          })(),
        },
      },
    };
    addItem(item, { count: item.quantity });
    toast.success('Added to cart!');
  };

  const tierButtons =
    !isPastEvent && event.ticketsAvailable
      ? event.ticketTiers
          ?.filter((tier) => tier.visible && !tier.secretLink)
          .map((tier) => {
            const tierKey = tier.id ? String(tier.id) : '';
            const sold = tierKey ? (tierSoldCounts[tierKey] ?? 0) : 0;
            const unavailable = isTierSoldOutForDisplay(tier, sold);
            return (
              <Button
                key={tier.id}
                onClick={() => handleAddToCart(tier)}
                label={`${tier.tierName} — ${formatMoneyAmount(tier.price, eventCurrency)}`}
                variant="solid"
                disabled={unavailable}
              />
            );
          })
      : null;

  const metaLine = formatCatalogMetaDate(event.date, {
    time: event.time,
    includeTime: !isPastEvent,
  });

  const titleClass = compact
    ? 'listing-title-board'
    : embedded
      ? 'listing-title'
      : 'listing-title min-w-0';

  const showEventInfo =
    Boolean(event.event_information) && (embedded || !isPastEvent);

  const copyBlock = (
    <div className="min-w-0 w-full space-y-3">
      <p className="catalog-meta">{metaLine}</p>
      <div className="flex items-start justify-between gap-4">
        <h3 className={titleClass}>{event.title}</h3>
        {tierButtons ? (
          <div className="flex shrink-0 flex-wrap justify-end gap-2">
            {tierButtons}
          </div>
        ) : null}
      </div>
      {event.location ? (
        <p className="listing-sub mt-1">{event.location}</p>
      ) : null}

      {!embedded && event.artists && event.artists.length > 0 ? (
        <ul className="listing-copy leading-snug">
          {event.artists.map((artist: Artist) => {
            const artistName =
              typeof artist === 'string' ? artist : artist.artistName;
            const artistKey = typeof artist === 'string' ? artist : artist.id;
            return <li key={artistKey}>{artistName}</li>;
          })}
        </ul>
      ) : null}

      {showEventInfo ? (
        <RichText
          content={event.event_information}
          className="listing-copy [&_.payload-richtext>:last-child]:mb-0"
        />
      ) : null}
    </div>
  );

  const body = copyBlock;

  if (embedded) {
    const gridGap = 'gap-4 lg:grid-cols-2 lg:gap-0';
    const galleryColumnClass =
      'min-w-0 pt-8 pb-0 lg:self-stretch lg:border-r lg:border-brand-gray lg:py-12 lg:pr-8';
    const copyColumnClass = 'min-w-0 space-y-4 pt-0 pb-8 lg:py-12 lg:pl-8';

    return (
      <div className={`grid items-start lg:items-stretch ${gridGap}`}>
        <div className={galleryColumnClass}>
          <ProductGallery slides={slides} mainFit="contain" />
        </div>
        <div className={copyColumnClass}>
          <div className="flex items-baseline justify-between gap-4">
            <p className="catalog-meta text-sm tracking-[0.04em] lg:text-base">
              {metaLine}
            </p>
            {backHref ? (
              <Link href={backHref} className="chrome-dismiss shrink-0">
                Back
              </Link>
            ) : null}
          </div>
          <div className="max-w-[90%]">
            <h2 className="listing-title">{event.title}</h2>
            {event.location ? (
              <p className="listing-sub mt-1">{event.location}</p>
            ) : null}
          </div>
          {event.artists && event.artists.length > 0 ? (
            <ul className="listing-copy leading-snug">
              {event.artists.map((artist: Artist) => {
                const artistName =
                  typeof artist === 'string' ? artist : artist.artistName;
                const artistKey =
                  typeof artist === 'string' ? artist : artist.id;
                return <li key={artistKey}>{artistName}</li>;
              })}
            </ul>
          ) : null}
          {embedded && tierButtons ? (
            <div className="flex flex-wrap gap-2">{tierButtons}</div>
          ) : null}
          {showEventInfo ? (
            <RichText
              content={event.event_information}
              className="listing-copy [&_.payload-richtext>:last-child]:mb-0"
            />
          ) : null}
        </div>
      </div>
    );
  }

  if (compact) {
    const insetClass =
      'px-[var(--site-gutter)] py-6 md:px-8 md:py-8';

    return (
      <div className="event-card-hit relative flex h-full min-h-full w-full flex-1 flex-col">
        <Link
          href={detailHref}
          scroll
          className="event-card-hit__link absolute inset-0 z-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
          aria-label={`View ${event.title}`}
        />
        <div
          className={`relative z-[1] flex min-w-0 w-full flex-1 flex-col pointer-events-none ${insetClass}`}
        >
          <div className="min-w-0 w-full space-y-3">
            <p className="catalog-meta">{metaLine}</p>
            <div className="w-full">
              <h3 className={`${titleClass} w-full`}>{event.title}</h3>
              {event.location ? (
                <p className="listing-sub mt-1">{event.location}</p>
              ) : null}
            </div>
            {artistsLine ? (
              <p className="listing-copy leading-snug">{artistsLine}</p>
            ) : null}
          </div>
          {showEventInfo || tierButtons ? (
            <div className="mt-auto flex w-full flex-col gap-3 pt-4">
              {showEventInfo ? (
                <RichText
                  content={event.event_information}
                  className="listing-copy w-full [&_.payload-richtext>:last-child]:mb-0"
                />
              ) : null}
              {tierButtons ? (
                <div className="relative z-10 flex w-full flex-wrap gap-2 pointer-events-auto">
                  {tierButtons}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <li className="grid items-start gap-6 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-14">
      {cover ? (
        <div className="relative aspect-square w-full">
          <CMSImage
            src={resolveMediaResource(cover, 'card')}
            alt={cover.alt}
            media={cover}
            fill
            className="object-cover"
            sizes="(min-width: 1024px) 16rem, 11rem"
          />
        </div>
      ) : (
        <div />
      )}
      {body}
    </li>
  );
};

export default EventListing;