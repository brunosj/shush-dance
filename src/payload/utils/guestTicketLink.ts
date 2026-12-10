import type { Payload } from 'payload';

import type { Event } from '../payload-types';

type TicketTier = NonNullable<Event['ticketTiers']>[number];

export type GuestTicketMatch = {
  event: Event;
  tier: TicketTier & { id: string };
};

export async function findGuestTicketByAccessCode(
  payload: Payload,
  code: string,
): Promise<GuestTicketMatch | null> {
  const trimmed = code.trim();
  if (!trimmed) return null;

  const result = await payload.find({
    collection: 'events',
    where: {
      and: [
        { ticketsAvailable: { equals: true } },
        { 'ticketTiers.accessCode': { equals: trimmed } },
      ],
    },
    limit: 5,
    depth: 0,
    overrideAccess: true,
  });

  for (const doc of result.docs as Event[]) {
    const tiers = doc.ticketTiers || [];
    for (const tier of tiers) {
      if (
        tier.secretLink &&
        tier.accessCode === trimmed &&
        tier.id &&
        !tier.strikeThrough
      ) {
        return { event: doc, tier: tier as TicketTier & { id: string } };
      }
    }
  }

  return null;
}

export function guestTicketUrl(accessCode: string): string {
  const base =
    process.env.PAYLOAD_PUBLIC_SERVER_URL?.replace(/\/$/, '') ||
    'https://shush.dance';
  return `${base}/guest/${accessCode}`;
}
