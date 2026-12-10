import { createHmac, randomBytes } from 'crypto';
import type { Payload } from 'payload';
import QRCode from 'qrcode';

const TOKEN_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
/** Door copies start with the 10 Dec 2026 event. Earlier nights stay out of pretix. */
const DOOR_SYNC_FROM = '2026-12-10';

type Admission = {
  id?: string;
  token: string;
  tierName?: string | null;
  holderName?: string | null;
  pretixOrderCode?: string | null;
  pretixSyncStatus?: 'pending' | 'synced' | 'failed' | null;
  pretixSyncError?: string | null;
  scannedAt?: string | null;
};

type SaleDoc = {
  id: string;
  status?: string;
  paymentStatus?: string;
  event?: string | { id?: string; date?: string | null } | null;
  customerEmail?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  eventDate?: string | null;
  eventTitle?: string | null;
  currency?: string | null;
  tickets?: Array<{
    ticketName?: string;
    quantity?: number;
    unitPrice?: number;
    answerSets?: Array<{
      answers?: Array<{ key?: string; value?: string }>;
    }>;
  }>;
  admissions?: Admission[];
  doorSync?: 'synced' | 'pending' | 'failed' | null;
};

function token(): string {
  const bytes = randomBytes(32);
  return Array.from(
    bytes,
    (byte) => TOKEN_ALPHABET[byte % TOKEN_ALPHABET.length],
  ).join('');
}

function calendarDay(value: string | null | undefined): string | null {
  if (!value) return null;
  return value.slice(0, 10);
}

function isOnDoorList(value: string | null | undefined): boolean {
  const day = calendarDay(value);
  return Boolean(day && day >= DOOR_SYNC_FROM);
}

type EventDoorFlags = {
  date?: string | null;
  doorQrCheckIn?: boolean | null;
};

async function loadEventForDoor(
  payload: Payload,
  sale: SaleDoc,
): Promise<EventDoorFlags | null> {
  if (sale.event && typeof sale.event === 'object') {
    return sale.event as EventDoorFlags;
  }
  const id = eventIdOf(sale);
  if (!id) return null;
  return (await payload.findByID({
    collection: 'events',
    id,
    depth: 0,
    overrideAccess: true,
  })) as EventDoorFlags;
}

function eventDateForDoor(
  sale: SaleDoc,
  event: EventDoorFlags | null,
): string | null {
  if (sale.eventDate) return sale.eventDate;
  if (event?.date) return event.date;
  return null;
}

async function saleUsesDoorQr(
  payload: Payload,
  sale: SaleDoc,
): Promise<boolean> {
  const event = await loadEventForDoor(payload, sale);
  if (!event?.doorQrCheckIn) return false;
  return isOnDoorList(eventDateForDoor(sale, event));
}

function eventIdOf(sale: SaleDoc): string | null {
  if (!sale.event) return null;
  if (typeof sale.event === 'string') return sale.event;
  return sale.event.id || null;
}

function holderFromAnswers(
  answers: Array<{ key?: string; value?: string }> | undefined,
  fallback: string,
): string {
  const map = new Map(
    (answers || []).map((answer) => [
      answer.key || '',
      (answer.value || '').trim(),
    ]),
  );
  return (
    map.get('name') || map.get('attendee') || map.get('firstName') || fallback
  );
}

export function buildAdmissions(sale: SaleDoc): Admission[] {
  const fallback =
    [sale.firstName, sale.lastName].filter(Boolean).join(' ') || 'Guest';
  const rows: Admission[] = [];
  for (const line of sale.tickets || []) {
    const count = Math.max(1, line.quantity || 1);
    for (let index = 0; index < count; index += 1) {
      rows.push({
        token: token(),
        tierName: line.ticketName || 'Ticket',
        holderName: holderFromAnswers(
          line.answerSets?.[index]?.answers,
          fallback,
        ),
        pretixSyncStatus: 'pending',
      });
    }
  }
  return rows;
}

function apiBase(): string {
  return (
    process.env.PRETIX_API_URL || 'https://door.shush.dance/api/v1'
  ).replace(/\/$/, '');
}

async function pretix<T>(path: string, init?: RequestInit): Promise<T> {
  const tokenValue = process.env.PRETIX_API_TOKEN;
  if (!tokenValue) throw new Error('PRETIX_API_TOKEN is not set');
  const response = await fetch(`${apiBase()}${path}`, {
    ...init,
    headers: {
      Authorization: `Token ${tokenValue}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(init?.headers || {}),
    },
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`pretix ${response.status} ${path}: ${body.slice(0, 400)}`);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

async function organizerSlug(): Promise<string> {
  if (process.env.PRETIX_ORGANIZER) return process.env.PRETIX_ORGANIZER;
  const listed = await pretix<{ results: Array<{ slug: string }> }>(
    '/organizers/',
  );
  const slug = listed.results?.[0]?.slug;
  if (!slug) throw new Error('No pretix organizer found');
  return slug;
}

function pretixSlug(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50);
  return slug || 'event';
}

function doorSummary(admissions: Admission[]): 'synced' | 'pending' | 'failed' {
  if (admissions.some((row) => row.pretixSyncStatus === 'failed'))
    return 'failed';
  if (admissions.every((row) => row.pretixSyncStatus === 'synced'))
    return 'synced';
  return 'pending';
}

async function ensurePretixEvent(
  payload: Payload,
  sale: SaleDoc,
): Promise<{
  organizer: string;
  eventSlug: string;
  itemIds: Map<string, number>;
}> {
  const id = eventIdOf(sale);
  if (!id) throw new Error('Ticket sale has no event');
  const event = await payload.findByID({
    collection: 'events',
    id,
    depth: 0,
    overrideAccess: true,
  });
  const organizer = await organizerSlug();
  const eventRecord = event as {
    slug?: string;
    title?: string;
    date?: string;
    currency?: string;
    pretixEvent?: string;
    ticketTiers?: Array<{
      tierName?: string;
      pretixItemId?: number;
      id?: string;
    }>;
  };
  let eventSlug = eventRecord.pretixEvent || '';
  if (!eventSlug) {
    eventSlug = pretixSlug(eventRecord.slug || `event-${id}`);
    const date = (
      eventRecord.date ||
      sale.eventDate ||
      new Date().toISOString()
    ).slice(0, 10);
    try {
      // pretix rejects live:true on create. Build the event offline first,
      // then add free items + a quota and take it live below.
      await pretix(`/organizers/${organizer}/events/`, {
        method: 'POST',
        body: JSON.stringify({
          name: { en: eventRecord.title || sale.eventTitle || 'SHUSH' },
          slug: eventSlug,
          live: false,
          is_public: false,
          currency: eventRecord.currency || sale.currency || 'EUR',
          date_from: `${date}T20:00:00`,
          has_subevents: false,
        }),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!message.includes('slug')) throw error;
    }
    await payload.update({
      collection: 'events',
      id,
      data: { pretixEvent: eventSlug },
      overrideAccess: true,
    });
  }

  const tiers = eventRecord.ticketTiers || [];
  const itemIds = new Map<string, number>();
  let tiersChanged = false;
  for (const tier of tiers) {
    const name = tier.tierName || 'Ticket';
    if (tier.pretixItemId) {
      itemIds.set(name, tier.pretixItemId);
      continue;
    }
    const created = await pretix<{ id: number }>(
      `/organizers/${organizer}/events/${eventSlug}/items/`,
      {
        method: 'POST',
        body: JSON.stringify({
          name: { en: name },
          default_price: '0.00',
          admission: true,
        }),
      },
    );
    tier.pretixItemId = created.id;
    itemIds.set(name, created.id);
    tiersChanged = true;
  }
  if (tiersChanged) {
    await payload.update({
      collection: 'events',
      id,
      data: { ticketTiers: tiers },
      overrideAccess: true,
    });
  }

  const itemIdList = [...itemIds.values()];
  if (itemIdList.length > 0) {
    const quotas = await pretix<{ results: Array<{ items?: number[] }> }>(
      `/organizers/${organizer}/events/${eventSlug}/quotas/`,
    );
    const covered = new Set(
      (quotas.results || []).flatMap((quota) => quota.items || []),
    );
    const missing = itemIdList.filter((itemId) => !covered.has(itemId));
    if (missing.length > 0) {
      // Unlimited quota so pretix can go live. Capacity stays enforced here.
      await pretix(`/organizers/${organizer}/events/${eventSlug}/quotas/`, {
        method: 'POST',
        body: JSON.stringify({
          name: 'Door',
          size: null,
          items: missing,
          variations: [],
          closed: false,
        }),
      });
    }
    try {
      await pretix(`/organizers/${organizer}/events/${eventSlug}/`, {
        method: 'PATCH',
        body: JSON.stringify({ live: true, is_public: false }),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      // Already live, or still missing shop config — orders can still be imported.
      if (!message.includes('live') && !message.includes('400')) throw error;
    }

    // The pretix admin UI creates a default list. The API does not, and
    // pretixSCAN has nothing to select until one exists.
    const lists = await pretix<{ count?: number }>(
      `/organizers/${organizer}/events/${eventSlug}/checkinlists/`,
    );
    if (!lists.count) {
      await pretix(
        `/organizers/${organizer}/events/${eventSlug}/checkinlists/`,
        {
          method: 'POST',
          body: JSON.stringify({
            name: 'Entrance',
            all_products: true,
            limit_products: [],
            include_pending: false,
          }),
        },
      );
    }
  }

  return { organizer, eventSlug, itemIds };
}

async function existingOrderCode(
  organizer: string,
  eventSlug: string,
  secret: string,
): Promise<string | null> {
  const found = await pretix<{ results: Array<{ order: string }> }>(
    `/organizers/${organizer}/events/${eventSlug}/orderpositions/?secret=${encodeURIComponent(secret)}`,
  );
  return found.results?.[0]?.order || null;
}

async function syncAdmissions(
  payload: Payload,
  sale: SaleDoc,
): Promise<Admission[]> {
  const admissions = [...(sale.admissions || [])];
  if (!admissions.length) return admissions;
  if (!process.env.PRETIX_API_TOKEN) {
    return admissions.map((row) =>
      row.pretixSyncStatus === 'synced'
        ? row
        : {
            ...row,
            pretixSyncStatus: 'pending',
            pretixSyncError: 'PRETIX_API_TOKEN is not set',
          },
    );
  }
  let provision: Awaited<ReturnType<typeof ensurePretixEvent>>;
  try {
    provision = await ensurePretixEvent(payload, sale);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return admissions.map((row) =>
      row.pretixSyncStatus === 'synced'
        ? row
        : { ...row, pretixSyncStatus: 'failed', pretixSyncError: message },
    );
  }

  for (const row of admissions) {
    if (row.pretixSyncStatus === 'synced' && row.pretixOrderCode) continue;
    try {
      const known = await existingOrderCode(
        provision.organizer,
        provision.eventSlug,
        row.token,
      );
      const item =
        provision.itemIds.get(row.tierName || '') ||
        [...provision.itemIds.values()][0];
      if (!item) throw new Error(`No pretix item for tier ${row.tierName}`);
      const code =
        known ||
        (
          await pretix<{ code: string }>(
            `/organizers/${provision.organizer}/events/${provision.eventSlug}/orders/`,
            {
              method: 'POST',
              body: JSON.stringify({
                status: 'p',
                email: sale.customerEmail || 'door@shush.dance',
                locale: 'en',
                sales_channel: 'web',
                positions: [
                  {
                    item,
                    price: '0.00',
                    attendee_name: row.holderName || 'Guest',
                    secret: row.token,
                  },
                ],
              }),
            },
          )
        ).code;
      row.pretixOrderCode = code;
      row.pretixSyncStatus = 'synced';
      row.pretixSyncError = '';
    } catch (error) {
      row.pretixSyncStatus = 'failed';
      row.pretixSyncError =
        error instanceof Error ? error.message : String(error);
    }
  }
  return admissions;
}

export async function finalizeTicketSaleForDoor(
  payload: Payload,
  saleId: string,
): Promise<SaleDoc | null> {
  try {
    const sale = (await payload.findByID({
      collection: 'ticket-sales',
      id: saleId,
      depth: 0,
      overrideAccess: true,
    })) as SaleDoc;
    if (sale.paymentStatus && sale.paymentStatus !== 'paid') return sale;
    if (!(await saleUsesDoorQr(payload, sale))) {
      if (sale.doorSync === 'pending' || sale.doorSync === 'failed') {
        await payload.update({
          collection: 'ticket-sales',
          id: saleId,
          data: { doorSync: null },
          overrideAccess: true,
        });
      }
      return sale;
    }
    const admissions = sale.admissions?.length
      ? sale.admissions
      : buildAdmissions(sale);
    const synced = await syncAdmissions(payload, { ...sale, admissions });
    const updated = await payload.update({
      collection: 'ticket-sales',
      id: saleId,
      data: { admissions: synced, doorSync: doorSummary(synced) },
      overrideAccess: true,
    });
    return updated as SaleDoc;
  } catch (error) {
    console.error('[ticket-door] finalize failed:', error);
    return null;
  }
}

export async function cancelDoorTickets(sale: SaleDoc): Promise<void> {
  if (!process.env.PRETIX_API_TOKEN) return;
  const id = eventIdOf(sale);
  if (!id) return;
  try {
    const organizer = await organizerSlug();
    const payload = await import('../../app/_api/localPayload').then((mod) =>
      mod.getLocalPayload(),
    );
    const event = (await payload.findByID({
      collection: 'events',
      id,
      depth: 0,
      overrideAccess: true,
    })) as { pretixEvent?: string };
    if (!event.pretixEvent) return;
    for (const row of sale.admissions || []) {
      if (!row.pretixOrderCode) continue;
      try {
        await pretix(
          `/organizers/${organizer}/events/${event.pretixEvent}/orders/${row.pretixOrderCode}/cancel/`,
          {
            method: 'POST',
            body: JSON.stringify({
              send_email: false,
              cancellation_fee: '0.00',
            }),
          },
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (
          !message.includes('already') &&
          !message.includes('canceled') &&
          !message.includes('cancelled')
        ) {
          console.error('[ticket-door] cancel failed:', message);
        }
      }
    }
  } catch (error) {
    console.error('[ticket-door] cancel failed:', error);
  }
}

export async function retryPendingDoorTickets(): Promise<void> {
  const { getLocalPayload } = await import('../../app/_api/localPayload');
  const payload = await getLocalPayload();
  const pending = await payload.find({
    collection: 'ticket-sales',
    where: {
      and: [
        { paymentStatus: { equals: 'paid' } },
        { doorSync: { not_equals: 'synced' } },
        { eventDate: { greater_than_equal: DOOR_SYNC_FROM } },
      ],
    },
    limit: 20,
    depth: 0,
    overrideAccess: true,
  });
  for (const sale of pending.docs) {
    await finalizeTicketSaleForDoor(payload, String(sale.id));
  }
}

export async function pullDoorCheckins(): Promise<void> {
  if (!process.env.PRETIX_API_TOKEN) return;
  const { getLocalPayload } = await import('../../app/_api/localPayload');
  const payload = await getLocalPayload();
  const organizer = await organizerSlug();
  const open = await payload.find({
    collection: 'ticket-sales',
    where: { doorSync: { equals: 'synced' } },
    limit: 30,
    depth: 0,
    overrideAccess: true,
  });
  for (const sale of open.docs as SaleDoc[]) {
    const id = eventIdOf(sale);
    if (!id) continue;
    const event = (await payload.findByID({
      collection: 'events',
      id,
      depth: 0,
      overrideAccess: true,
    })) as { pretixEvent?: string };
    if (!event.pretixEvent) continue;
    let changed = false;
    for (const row of sale.admissions || []) {
      if (!row.pretixOrderCode || row.scannedAt) continue;
      const order = await pretix<{
        positions: Array<{
          secret?: string;
          checkins?: Array<{ datetime?: string }>;
        }>;
      }>(
        `/organizers/${organizer}/events/${event.pretixEvent}/orders/${row.pretixOrderCode}/`,
      );
      const when = order.positions?.find(
        (position) => position.secret === row.token,
      )?.checkins?.[0]?.datetime;
      if (when) {
        row.scannedAt = when;
        changed = true;
      }
    }
    if (changed) {
      await payload.update({
        collection: 'ticket-sales',
        id: sale.id,
        data: { admissions: sale.admissions },
        overrideAccess: true,
      });
    }
  }
}

export async function recordQrEmailSent(
  payload: Payload,
  saleId: string,
): Promise<void> {
  await payload.update({
    collection: 'ticket-sales',
    id: saleId,
    data: { qrEmailSent: true },
    overrideAccess: true,
  });
}

export type DoorPass = {
  cid: string;
  holderName: string;
  tierName: string;
  url: string;
};

export async function ticketQrEmail(
  admissions: Admission[] | undefined,
): Promise<{
  passes: DoorPass[];
  attachments: Array<Record<string, unknown>>;
}> {
  const base = (
    process.env.PAYLOAD_PUBLIC_SERVER_URL || 'https://shush.dance'
  ).replace(/\/$/, '');
  const passes: DoorPass[] = [];
  const attachments: Array<Record<string, unknown>> = [];
  for (const row of admissions || []) {
    const cid = `ticket-${createHmac('sha256', row.token).digest('hex').slice(0, 12)}`;
    const png = await QRCode.toBuffer(row.token, { width: 560, margin: 2 });
    attachments.push({
      filename: `${cid}.png`,
      content: png,
      cid,
      contentDisposition: 'inline',
      contentType: 'image/png',
    });
    passes.push({
      cid,
      holderName: row.holderName || 'Guest',
      tierName: row.tierName || 'Ticket',
      url: `${base}/t/${row.token}`,
    });
  }
  return { passes, attachments };
}
