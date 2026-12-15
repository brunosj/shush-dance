import type { Payload } from 'payload';

import type { Event } from '../payload-types';

type TierRow = NonNullable<Event['ticketTiers']>[number];

export function tierMaxQuantity(
  tier: Pick<TierRow, 'maxQuantity'>,
): number | null {
  const max = tier.maxQuantity;
  if (typeof max !== 'number' || !Number.isFinite(max) || max < 1) {
    return null;
  }
  return Math.floor(max);
}

/** Paid, non-refunded units for one tier (from ticket-sales line items). */
export async function countPaidTierUnits(
  payload: Payload,
  eventId: string,
  tierId: string,
): Promise<number> {
  const byEvent = await getTierSoldCountsForEventIds(payload, [eventId]);
  return byEvent[eventId]?.[tierId] ?? 0;
}

/**
 * eventId → tierId → paid unit count (excludes refunded/cancelled sales).
 */
export async function getTierSoldCountsForEventIds(
  payload: Payload,
  eventIds: string[],
): Promise<Record<string, Record<string, number>>> {
  const ids = [...new Set(eventIds.filter(Boolean))];
  const result: Record<string, Record<string, number>> = {};
  for (const id of ids) {
    result[id] = {};
  }
  if (ids.length === 0) return result;

  let page = 1;
  let hasNextPage = true;

  while (hasNextPage) {
    const sales = await payload.find({
      collection: 'ticket-sales',
      depth: 0,
      limit: 200,
      page,
      overrideAccess: true,
      where: {
        and: [
          { event: { in: ids } },
          { paymentStatus: { equals: 'paid' } },
          {
            status: {
              not_in: ['cancelled', 'refunded'],
            },
          },
        ],
      },
    });

    for (const sale of sales.docs) {
      const eventRef = sale.event;
      const eventId =
        typeof eventRef === 'string'
          ? eventRef
          : eventRef && typeof eventRef === 'object' && 'id' in eventRef
            ? String(eventRef.id)
            : null;
      if (!eventId || !result[eventId]) continue;

      const lines = Array.isArray(sale.tickets) ? sale.tickets : [];
      for (const line of lines) {
        const tierId =
          typeof line.tierId === 'string' ? line.tierId.trim() : '';
        if (!tierId) continue;
        const qty =
          typeof line.quantity === 'number' && line.quantity > 0
            ? line.quantity
            : 1;
        result[eventId][tierId] = (result[eventId][tierId] || 0) + qty;
      }
    }

    hasNextPage = sales.hasNextPage;
    page += 1;
  }

  return result;
}

export function isTierSoldOutForDisplay(
  tier: Pick<TierRow, 'strikeThrough' | 'maxQuantity'>,
  soldUnits: number,
): boolean {
  if (tier.strikeThrough) return true;
  const max = tierMaxQuantity(tier);
  if (max === null) return false;
  return soldUnits >= max;
}

export async function assertTierCapacity(
  payload: Payload,
  args: {
    eventId: string;
    tier: TierRow;
    tierId: string;
    quantityInCart: number;
    soldCache?: Map<string, number>;
  },
): Promise<void> {
  const max = tierMaxQuantity(args.tier);
  if (max === null) return;

  const cacheKey = `${args.eventId}:${args.tierId}`;
  let sold: number;
  if (args.soldCache?.has(cacheKey)) {
    sold = args.soldCache.get(cacheKey)!;
  } else {
    sold = await countPaidTierUnits(payload, args.eventId, args.tierId);
    args.soldCache?.set(cacheKey, sold);
  }

  if (sold + args.quantityInCart > max) {
    const remaining = max - sold;
    const label = args.tier.tierName || 'Ticket';
    if (remaining <= 0) {
      throw new Error(`Ticket tier "${label}" is sold out`);
    }
    throw new Error(
      `Ticket tier "${label}" only has ${remaining} ticket${remaining === 1 ? '' : 's'} left`,
    );
  }
}
