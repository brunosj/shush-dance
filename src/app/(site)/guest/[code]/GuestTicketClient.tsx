'use client';

import Link from 'next/link';
import toast from 'react-hot-toast';
import { useShoppingCart } from 'use-shopping-cart';

import type { Event, Media } from '../../../../payload/payload-types';
import { isTierSoldOutForDisplay } from '../../../../payload/utils/ticketTierCapacity';
import { normalizeBuyerQuestionDefs } from '../../../../utilities/buyerQuestions';
import {
  canAddCurrencyToCart,
  formatMoneyAmount,
  normalizeCurrency,
} from '../../../../utilities/currency';
import {
  buildTicketCartId,
  DEFAULT_TICKET_VAT_RATE,
} from '../../../../utilities/tax';
import Button from '../../../_components/Button';
import { CMSImage } from '../../../_components/CMSImage';
import { Reveal } from '../../../_components/Reveal';
import { formatDate } from '../../../_utilities/formatDateTime';
import { resolveMediaResource } from '../../../_utilities/getMediaUrl';

type Tier = NonNullable<Event['ticketTiers']>[number] & { id: string };

function eventFlyers(event: Event): Media[] {
  const multi = (
    Array.isArray(
      (event as Event & { images?: Array<{ image?: string | Media | null }> })
        .images,
    )
      ? (event as Event & { images?: Array<{ image?: string | Media | null }> })
          .images
      : []
  )
    .map((row) => row?.image)
    .filter((img): img is Media => Boolean(img) && typeof img !== 'string');

  const legacy =
    event.image && typeof event.image !== 'string' ? event.image : null;

  return [...multi, ...(legacy ? [legacy] : [])].filter(
    (img, idx, arr) => arr.findIndex((x) => x.id === img.id) === idx,
  );
}

export function GuestTicketClient({
  event,
  tier,
  accessCode,
  tierSoldCounts = {},
}: {
  event: Event;
  tier: Tier;
  accessCode: string;
  tierSoldCounts?: Record<string, number>;
}) {
  const { addItem, cartDetails } = useShoppingCart();
  const sold = tierSoldCounts[tier.id] ?? 0;
  const unavailable = isTierSoldOutForDisplay(tier, sold);
  const eventCurrency = normalizeCurrency(
    (event as Event & { currency?: string | null }).currency,
  );
  const flyers = eventFlyers(event);

  const handleAddToCart = () => {
    const allowed = canAddCurrencyToCart(cartDetails, eventCurrency);
    if (allowed.ok === false) {
      toast.error(
        `Your cart is in ${allowed.cartCurrency}. Empty it before adding ${eventCurrency} tickets.`,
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

    addItem(
      {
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
            accessCode,
            buyerQuestionsJson: (() => {
              const normalized = normalizeBuyerQuestionDefs(
                (tier as { buyerQuestions?: unknown }).buyerQuestions,
              );
              return normalized.length > 0 ? JSON.stringify(normalized) : '';
            })(),
          },
        },
      },
      { count: 1 },
    );
    toast.success('Added to cart!');
  };

  return (
    <main className="layout site-gutter pb-16 lg:pb-24">
      <div className="max-w-4xl mx-auto">
        <div
          className={
            flyers.length > 0
              ? 'flex flex-col gap-10 lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,20rem)] lg:gap-14 xl:gap-20 lg:items-start'
              : 'max-w-xl'
          }
        >
          {flyers.length > 0 ? (
            <Reveal immediate variant="fadeUp" className="space-y-4 w-full">
              {flyers.map((img, index) => (
                <CMSImage
                  key={img.id}
                  src={resolveMediaResource(img, 'card')}
                  alt={img.alt || event.title}
                  media={img}
                  width={800}
                  height={1000}
                  sizes="(max-width: 1024px) 100vw, 55vw"
                  className={
                    index === 0
                      ? 'w-full h-auto object-contain'
                      : 'w-full max-w-sm h-auto object-contain opacity-90'
                  }
                />
              ))}
            </Reveal>
          ) : null}

          <Reveal
            immediate
            delay={flyers.length > 0 ? 0.08 : 0}
            variant="fadeUp"
            className="space-y-6 lg:sticky lg:top-28"
          >
            <p className="text-xs tracking-[0.12em] uppercase">Guest ticket</p>
            <div className="space-y-2">
              <h1 className="text-2xl lg:text-3xl font-semibold leading-tight">
                {event.title}
              </h1>
              {event.location ? (
                <p className="text-base text-darkGray">@ {event.location}</p>
              ) : null}
              <p className="text-sm lg:text-base">
                {formatDate(event.date)}
                {event.time ? ` · ${event.time}` : ''}
              </p>
            </div>

            <div className="pt-2 space-y-4 border-t border-black/10">
              <p className="text-lg lg:text-xl">
                <span className="font-medium">{tier.tierName}</span>
                <span className="text-darkGray"> · </span>
                {formatMoneyAmount(tier.price, eventCurrency)}
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Button
                  onClick={handleAddToCart}
                  label="Add to cart"
                  textStyles="text-base"
                  disabled={unavailable}
                />
                <Link href="/cart" className="text-sm underline textHover">
                  View cart
                </Link>
              </div>
              {unavailable ? (
                <p className="text-sm text-darkGray">
                  This offer is no longer available.
                </p>
              ) : null}
            </div>
          </Reveal>
        </div>
      </div>
    </main>
  );
}
