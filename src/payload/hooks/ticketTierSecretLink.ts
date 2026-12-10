import { randomBytes } from 'crypto';
import type { CollectionBeforeChangeHook } from 'payload';

export const assignTicketTierAccessCodes: CollectionBeforeChangeHook = ({
  data,
}) => {
  const tiers = data?.ticketTiers;
  if (!Array.isArray(tiers)) return data;

  data.ticketTiers = tiers.map((tier: Record<string, unknown>) => {
    const next = { ...tier };
    if (next.secretLink) {
      const current = next.accessCode;
      if (typeof current !== 'string' || !current.trim()) {
        next.accessCode = randomBytes(16).toString('hex');
      }
    } else {
      next.accessCode = null;
    }
    return next;
  });

  return data;
};
