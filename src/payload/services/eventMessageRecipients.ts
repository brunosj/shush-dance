import type { Payload } from 'payload';

export type EventMessageRecipient = {
  email: string;
  firstName: string;
};

export async function listPaidHoldersForEvent(
  payload: Payload,
  eventId: string,
): Promise<EventMessageRecipient[]> {
  const sales = await payload.find({
    collection: 'ticket-sales',
    where: {
      and: [
        { event: { equals: eventId } },
        { paymentStatus: { equals: 'paid' } },
        { status: { not_in: ['cancelled', 'refunded'] } },
      ],
    },
    limit: 10000,
    depth: 0,
  });

  const byEmail = new Map<string, EventMessageRecipient>();
  for (const sale of sales.docs) {
    const email = String(sale.customerEmail || '')
      .trim()
      .toLowerCase();
    if (!email || byEmail.has(email)) continue;
    byEmail.set(email, {
      email,
      firstName: String(sale.firstName || '').trim(),
    });
  }

  return [...byEmail.values()];
}
